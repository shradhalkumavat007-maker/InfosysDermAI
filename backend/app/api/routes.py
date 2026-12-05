import os
import cv2
import numpy as np
import base64
import time
import secrets
from datetime import datetime, date
from fastapi import APIRouter, File, UploadFile, HTTPException, Query, status, Depends, Response
from typing import List, Optional, Callable

from app.core.config import settings
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token,
    generate_secure_token,
    security_bearer
)
from app.models.schemas import (
    HealthCheckResponse,
    ImageAnalysisResponse,
    ImageMetadata,
    DiseasePredictionResponse,
    LoginRequest,
    AuthResponse,
    UserResponse,
    DoctorResponse,
    AppointmentCreateRequest,
    AppointmentNotesUpdateRequest,
    AppointmentResponse,
    DiseaseInfoItem,
    ReportResponse,
    NotificationItem,
    AdminStatsResponse,
)
from app.services.quality_check import assess_image_quality
from app.services.preprocessing import preprocess_image
from app.services.ai_engine import predict_skin_condition, generate_heatmap_for_saved_image
from app.services.disease_info import list_diseases, get_disease_by_id
from app.services.pdf_generator import generate_clinical_report_pdf
from app.services import storage

router = APIRouter()


def _normalize_role(role_val: Optional[str]) -> str:
    """Normalizes role aliases consistently across login, JWTs, and RBAC checks."""
    cleaned = (role_val or "patient").strip().lower()
    if cleaned in ("doctor", "clinician"):
        return "clinician"
    if cleaned in ("admin", "administrator"):
        return "admin"
    return cleaned


# -------------------------------------------------------------
# Auth Helper: Dependency to get current user from Bearer token
# -------------------------------------------------------------
async def get_current_user_optional(credentials=Depends(security_bearer)) -> Optional[dict]:
    """Returns authenticated user if a valid Bearer token is provided, or None."""
    if not credentials or not credentials.credentials:
        return None
    token = credentials.credentials
    payload = decode_access_token(token)
    if not payload:
        return None
    user_id = payload.get("sub")
    if not user_id:
        return None
    user = storage.get_user_by_id(user_id)
    if not user:
        return None
    token_role = payload.get("role")
    if token_role and _normalize_role(token_role) != _normalize_role(user.get("role")):
        return None
    return user


async def get_current_user(credentials=Depends(security_bearer)) -> dict:
    """Enforces authentication and returns current user dict."""
    user = await get_current_user_optional(credentials)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please provide a valid session token.",
            headers={"WWW-Authenticate": "Bearer"}
        )
    return user


def require_roles(*allowed_roles: str) -> Callable:
    """Factory returning a FastAPI dependency enforcing role-based access control."""
    normalized_allowed = {_normalize_role(r) for r in allowed_roles}

    async def _role_guard(current_user: dict = Depends(get_current_user)) -> dict:
        if _normalize_role(current_user.get("role")) not in normalized_allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. Required role: {', '.join(allowed_roles)}."
            )
        return current_user
    return _role_guard


require_admin = require_roles("admin")
require_clinician_or_admin = require_roles("clinician", "admin")


def calculate_age_from_dob(dob_str: str) -> int:
    """Calculates age in years from various standard date formats (YYYY-MM-DD, DD-MM-YYYY, etc.)."""
    if not dob_str:
        return 30
    date_clean = dob_str.strip()
    formats = ["%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%Y/%m/%d", "%m/%d/%Y", "%m-%d-%Y"]
    born = None
    for fmt in formats:
        try:
            born = datetime.strptime(date_clean, fmt).date()
            break
        except Exception:
            continue
    if not born:
        return 30
    today = date.today()
    return today.year - born.year - ((today.month, today.day) < (born.month, born.day))


# -------------------------------------------------------------
# 1. Health Check
# -------------------------------------------------------------
@router.get("/health", response_model=HealthCheckResponse, summary="API Health Check")
async def health_check():
    return HealthCheckResponse(
        status="ok",
        app=settings.PROJECT_NAME,
        version=settings.VERSION,
        message="DermAI Clinical Backend API is operational and ready."
    )


# -------------------------------------------------------------
# 2. Simplified Direct Role-Based Login (Patient / Doctor / Admin)
# -------------------------------------------------------------
@router.post("/auth/login", response_model=AuthResponse, summary="Direct sign-in for Patient, Doctor, or Admin")
async def login(req: LoginRequest):
    """
    Authenticates directly with Name, Age, Email, Password, and selected Role
    (Patient, Doctor, Admin) without requiring prior registration, OTP, or approval.
    """
    normalized_role = _normalize_role(req.role)
    if normalized_role not in ("patient", "clinician", "admin"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid role selected. Please choose Patient, Doctor, or Admin."
        )

    pwd_hash = hash_password(req.password)
    user = storage.upsert_direct_login_user(
        name=req.name,
        age=req.age,
        email=req.email,
        role=normalized_role,
        password_hash=pwd_hash,
    )
    token = create_access_token(user["id"], normalized_role, user["email"])
    user_payload = {**user, "role": normalized_role}

    return AuthResponse(
        success=True,
        message="Signed in successfully.",
        user=UserResponse(**user_payload),
        token=token
    )


@router.get("/auth/me", response_model=UserResponse, summary="Get current authenticated user profile")
async def get_my_profile(current_user: dict = Depends(get_current_user)):
    normalized_user = {**current_user, "role": _normalize_role(current_user.get("role", "patient"))}
    return UserResponse(**normalized_user)


@router.get("/auth/users", response_model=List[UserResponse], summary="List users (Admin only)")
async def get_all_users(
    role: Optional[str] = Query(None),
    admin_user: dict = Depends(require_admin),
):
    users = storage.list_users(role=role)
    return [UserResponse(**u) for u in users]


# -------------------------------------------------------------
# 3. Doctor Directory
# -------------------------------------------------------------
@router.get("/doctors", response_model=List[DoctorResponse], summary="List available dermatologists")
async def get_doctors():
    doctors = storage.list_doctors(include_pending=False)
    return [DoctorResponse(**d) for d in doctors]


@router.get("/doctors/{doctor_id}", response_model=DoctorResponse, summary="Get doctor details")
async def get_doctor_details(doctor_id: str):
    doc = storage.get_doctor_by_id(doctor_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return DoctorResponse(**doc)


# -------------------------------------------------------------
# 4. Appointment Booking & Doctor Dashboard Management
# -------------------------------------------------------------
@router.post("/appointments", response_model=AppointmentResponse, summary="Book an appointment with a doctor")
async def book_appointment(
    req: AppointmentCreateRequest,
    current_user: dict = Depends(get_current_user),
):
    payload = req.model_dump()
    if current_user.get("role") == "patient":
        if payload.get("patient_id") and payload["patient_id"] != current_user.get("id"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients may only book appointments for their own account."
            )
        payload["patient_id"] = current_user.get("id")
        payload["patient_name"] = current_user.get("name", payload.get("patient_name"))
    created = storage.create_appointment(payload)
    return AppointmentResponse(**created)


@router.get("/appointments", response_model=List[AppointmentResponse], summary="List appointments with optional filters")
async def get_appointments(
    patient_id: Optional[str] = Query(None),
    doctor_id: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") == "patient":
        if patient_id and patient_id != current_user.get("id"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients can only view their own appointments."
            )
        patient_id = current_user.get("id")
    apts = storage.list_appointments(patient_id=patient_id, doctor_id=doctor_id, status=status_filter)
    return [AppointmentResponse(**a) for a in apts]


@router.get("/appointments/{apt_id}", response_model=AppointmentResponse, summary="Get single appointment details")
async def get_single_appointment(
    apt_id: str,
    current_user: dict = Depends(get_current_user),
):
    apt = storage.get_appointment_by_id(apt_id)
    if not apt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if current_user.get("role") == "patient" and apt.get("patient_id") != current_user.get("id"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this appointment.")
    return AppointmentResponse(**apt)


@router.put("/appointments/{apt_id}/notes", response_model=AppointmentResponse, summary="Doctor adds consultation notes and follow-up")
async def update_consultation_notes(
    apt_id: str,
    req: AppointmentNotesUpdateRequest,
    current_user: dict = Depends(require_clinician_or_admin),
):
    updated = storage.update_appointment_notes(
        apt_id=apt_id,
        doctor_notes=req.doctor_notes,
        follow_up_recommended=req.follow_up_recommended,
        new_status=req.status or "completed"
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return AppointmentResponse(**updated)


# -------------------------------------------------------------
# 5. Disease Information & Care Suggestions (Non-prescriptive)
# -------------------------------------------------------------
@router.get("/disease-info", response_model=List[DiseaseInfoItem], summary="Get skin disease guide, symptoms, and safe precautions")
async def get_disease_guide(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None)
):
    items = list_diseases(search=search, category=category)
    return [DiseaseInfoItem(**d) for d in items]


@router.get("/disease-info/{disease_id}", response_model=DiseaseInfoItem, summary="Get detailed guide for specific skin condition")
async def get_single_disease_info(disease_id: str):
    item = get_disease_by_id(disease_id)
    if not item:
        raise HTTPException(status_code=404, detail="Disease information not found")
    return DiseaseInfoItem(**item)


# -------------------------------------------------------------
# 6. Image Analysis & AI Prediction Pipeline
# -------------------------------------------------------------
@router.post("/images/analyze", response_model=ImageAnalysisResponse, summary="Assess image quality and perform DL preprocessing")
async def analyze_image_endpoint(file: UploadFile = File(...)):
    """
    Validates uploaded skin lesion photo, computes OpenCV quality metrics,
    and returns preprocessing parameters.
    """
    if file.content_type not in settings.ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{file.content_type}'. Allowed types: {', '.join(settings.ALLOWED_IMAGE_TYPES)}"
        )

    contents = await file.read()
    file_size = len(contents)
    if file_size == 0:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if file_size > settings.MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed size of {settings.MAX_FILE_SIZE_BYTES // (1024 * 1024)}MB."
        )
    if file_size > settings.MAX_FILE_SIZE_BYTES:
        raise HTTPException(status_code=413, detail=f"File exceeds maximum allowed size of {settings.MAX_FILE_SIZE_BYTES // (1024 * 1024)}MB.")

    np_buffer = np.frombuffer(contents, np.uint8)
    image_bgr = cv2.imdecode(np_buffer, cv2.IMREAD_COLOR)
    if image_bgr is None:
        raise HTTPException(status_code=400, detail="Unable to decode image. Please upload a valid image.")

    height, width, _ = image_bgr.shape
    quality_metrics = assess_image_quality(image_bgr)
    _, preview_b64, prep_details = preprocess_image(image_bgr)

    metadata = ImageMetadata(
        filename=file.filename or "uploaded_image",
        content_type=file.content_type,
        width=width,
        height=height,
        size_bytes=file_size
    )

    return ImageAnalysisResponse(
        success=True,
        message="Image quality check and preprocessing completed successfully.",
        metadata=metadata,
        quality=quality_metrics,
        preprocessing=prep_details,
        preview_base64=preview_b64
    )


def _resolve_patient_scope(requested_patient_id: Optional[str], current_user: dict) -> Optional[str]:
    """Patients may only access their own records; clinicians and admins may filter freely."""
    if current_user.get("role") == "patient":
        if requested_patient_id and requested_patient_id != current_user.get("id"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: patients can only view their own clinical records."
            )
        return current_user.get("id")
    return requested_patient_id


def _assert_record_access(record: dict, current_user: dict, resource_label: str = "record") -> None:
    if current_user.get("role") == "patient" and record.get("patient_id") != current_user.get("id"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied to this {resource_label}."
        )


def _decode_saved_analysis_image(analysis: dict) -> Optional[np.ndarray]:
    """Loads original uploaded image from disk artifacts or falls back to stored base64 preview."""
    rel_path = (analysis.get("artifact_paths") or {}).get("original_path")
    if rel_path:
        abs_path = os.path.join(storage.DATA_DIR, rel_path)
        if os.path.isfile(abs_path):
            img = cv2.imread(abs_path, cv2.IMREAD_COLOR)
            if img is not None:
                return img

    for key in ("original_image_base64", "image_preview_base64"):
        b64_val = analysis.get(key)
        if b64_val:
            try:
                raw = base64.b64decode(b64_val)
                arr = np.frombuffer(raw, np.uint8)
                img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
                if img is not None:
                    return img
            except Exception:
                continue
    return None


@router.post("/images/predict", response_model=DiseasePredictionResponse, summary="Perform AI prediction, confidence scoring, and save to patient history")
async def predict_image_endpoint(
    file: UploadFile = File(...),
    patient_id: Optional[str] = Query(None),
    patient_name: Optional[str] = Query(None),
    body_location: Optional[str] = Query("Skin Lesion"),
    current_user: dict = Depends(get_current_user),
):
    """
    Performs full clinical AI workflow:
    1. OpenCV Image Quality Analysis
    2. Deep Learning Preprocessing
    3. AI / CV lesion prediction and authentic Grad-CAM heatmap generation (when CNN weights exist)
    4. Persists original image, heatmap status, analysis record, and report to database
    """
    if current_user.get("role") == "patient":
        if patient_id and patient_id != current_user.get("id"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients may only submit skin analyses under their own account."
            )
        effective_patient_id = current_user.get("id")
        effective_patient_name = current_user.get("name", "Patient")
    else:
        effective_patient_id = patient_id or current_user.get("id")
        effective_patient_name = patient_name or current_user.get("name", "Clinical Patient")

    if file.content_type not in settings.ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{file.content_type}'."
        )

    contents = await file.read()
    file_size = len(contents)
    if file_size == 0:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if file_size > settings.MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed size of {settings.MAX_FILE_SIZE_BYTES // (1024 * 1024)}MB."
        )

    np_buffer = np.frombuffer(contents, np.uint8)
    image_bgr = cv2.imdecode(np_buffer, cv2.IMREAD_COLOR)
    if image_bgr is None:
        raise HTTPException(status_code=400, detail="Unable to decode image.")

    height, width, _ = image_bgr.shape
    quality_metrics = assess_image_quality(image_bgr)
    _, preview_b64, _ = preprocess_image(image_bgr)

    # Perform actual AI / CV prediction (includes authentic heatmap object or unavailable status)
    prediction_result = predict_skin_condition(image_bgr)
    heatmap_result = prediction_result.get("heatmap")

    metadata = ImageMetadata(
        filename=file.filename or "skin_scan.jpg",
        content_type=file.content_type,
        width=width,
        height=height,
        size_bytes=file_size
    )

    anl_id = f"ANL-{datetime.now().strftime('%Y')}-{int(datetime.now().timestamp() * 1000) % 100000:05d}"
    artifact_paths = storage.save_analysis_artifacts(
        analysis_id=anl_id,
        original_bytes=contents,
        original_filename=metadata.filename,
        heatmap=heatmap_result,
    )

    # Resolve patient demographics if available so reports display accurate metadata
    patient_record = storage.get_user_by_id(effective_patient_id) if effective_patient_id else None
    patient_age = patient_record.get("age") if patient_record else None
    patient_gender = patient_record.get("gender") if patient_record else None

    # Save to database
    analysis_record = storage.save_analysis({
        "id": anl_id,
        "patient_id": effective_patient_id,
        "patient_name": effective_patient_name,
        "patient_age": patient_age,
        "patient_gender": patient_gender,
        "body_location": body_location,
        "image_filename": metadata.filename,
        "image_preview_base64": preview_b64,
        "artifact_paths": artifact_paths,
        "quality_metrics": quality_metrics.model_dump(),
        "prediction": prediction_result,
        "heatmap": heatmap_result,
    })

    return DiseasePredictionResponse(
        success=True,
        message="AI skin lesion prediction completed successfully.",
        metadata=metadata,
        quality=quality_metrics,
        prediction=prediction_result,
        heatmap=heatmap_result,
        preview_base64=preview_b64,
        analysis_id=analysis_record["id"]
    )


@router.get("/analyses", summary="List patient skin analyses")
async def list_patient_analyses(
    patient_id: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
):
    scoped_patient_id = _resolve_patient_scope(patient_id, current_user)
    return storage.list_analyses(patient_id=scoped_patient_id)


@router.get("/analyses/{analysis_id}", summary="Get single analysis details")
async def get_single_analysis(
    analysis_id: str,
    current_user: dict = Depends(get_current_user),
):
    anl = storage.get_analysis_by_id(analysis_id)
    if not anl:
        raise HTTPException(status_code=404, detail="Analysis not found")
    _assert_record_access(anl, current_user, "analysis")
    return anl


@router.post("/analyses/{analysis_id}/heatmap", summary="Generate or retrieve authentic Grad-CAM explainability heatmap for a saved analysis")
async def generate_analysis_heatmap_endpoint(
    analysis_id: str,
    current_user: dict = Depends(get_current_user),
):
    anl = storage.get_analysis_by_id(analysis_id)
    if not anl:
        raise HTTPException(status_code=404, detail="Analysis not found")
    _assert_record_access(anl, current_user, "analysis")

    existing_hm = anl.get("heatmap") or (anl.get("prediction") or {}).get("heatmap")
    if existing_hm and existing_hm.get("available"):
        return existing_hm

    image_bgr = _decode_saved_analysis_image(anl)
    if image_bgr is None:
        raise HTTPException(status_code=422, detail="Original skin image could not be loaded for this analysis.")

    predicted_class = (anl.get("prediction") or {}).get("predicted_class")
    heatmap_result = generate_heatmap_for_saved_image(image_bgr, predicted_class_name=predicted_class)

    if heatmap_result.get("available"):
        artifact_paths = dict(anl.get("artifact_paths") or {})
        artifact_paths.update(
            storage.save_analysis_artifacts(analysis_id=analysis_id, heatmap=heatmap_result)
        )
        updated_pred = dict(anl.get("prediction") or {})
        updated_pred["heatmap"] = heatmap_result
        storage.update_analysis(
            analysis_id,
            {"heatmap": heatmap_result, "prediction": updated_pred, "artifact_paths": artifact_paths},
        )
    else:
        storage.update_analysis(analysis_id, {"heatmap": heatmap_result})

    return heatmap_result


# -------------------------------------------------------------
# 7. Reports & Downloadable PDF Generation
# -------------------------------------------------------------
@router.get("/reports", response_model=List[ReportResponse], summary="List clinical reports")
async def list_reports_endpoint(
    patient_id: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
):
    scoped_patient_id = _resolve_patient_scope(patient_id, current_user)
    reports = storage.list_reports(patient_id=scoped_patient_id)
    return [ReportResponse(**r) for r in reports]


@router.get("/reports/{report_id}", response_model=ReportResponse, summary="Get single clinical report")
async def get_single_report(
    report_id: str,
    current_user: dict = Depends(get_current_user),
):
    rep = storage.get_report_by_id(report_id)
    if not rep:
        raise HTTPException(status_code=404, detail="Report not found")
    _assert_record_access(rep, current_user, "report")
    return ReportResponse(**rep)


@router.get("/reports/{report_id}/pdf", summary="Download official PDF Clinical Examination Report")
async def download_report_pdf(
    report_id: str,
    current_user: dict = Depends(get_current_user),
):
    """
    Generates and returns an official, printable PDF tele-dermatology examination report.
    """
    report = storage.get_report_by_id(report_id)
    if not report:
        raise HTTPException(status_code=404, detail=f"Report '{report_id}' not found.")
    _assert_record_access(report, current_user, "report")

    analysis = None
    if report.get("analysis_id"):
        analysis = storage.get_analysis_by_id(report["analysis_id"])

    pdf_bytes = generate_clinical_report_pdf(report, analysis)

    filename = f"DermAI_Clinical_Report_{report_id}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Access-Control-Expose-Headers": "Content-Disposition"
        }
    )


# -------------------------------------------------------------
# 8. Notifications
# -------------------------------------------------------------
@router.get("/notifications", response_model=List[NotificationItem], summary="Get notifications")
async def get_notifications(
    user_id: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
):
    effective_user_id = current_user.get("id") if current_user.get("role") != "admin" else user_id
    effective_role = current_user.get("role") if current_user.get("role") != "admin" else role
    items = storage.list_notifications(user_id=effective_user_id, role=effective_role)
    return [NotificationItem(**n) for n in items]


@router.put("/notifications/{notif_id}/read", summary="Mark notification as read")
async def read_notification(
    notif_id: str,
    current_user: dict = Depends(get_current_user),
):
    notif = storage.get_notification_by_id(notif_id)
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    user_role = current_user.get("role")
    if user_role != "admin":
        n_uid = notif.get("user_id")
        n_role = notif.get("role")
        is_owner = n_uid == current_user.get("id")
        is_broadcast_for_role = n_uid == "all" and n_role in (user_role, "all", None)
        if not (is_owner or is_broadcast_for_role):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this notification.")
    success = storage.mark_notification_read(notif_id)
    return {"success": success}


# -------------------------------------------------------------
# 9. Admin Dashboard Metrics
# -------------------------------------------------------------
@router.get("/admin/stats", response_model=AdminStatsResponse, summary="System metrics and administrative statistics")
async def get_admin_statistics(admin_user: dict = Depends(require_admin)):
    metrics = storage.get_admin_metrics()
    return AdminStatsResponse(**metrics)
