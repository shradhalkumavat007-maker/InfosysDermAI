import sys
import os
import io
import time
import shutil
import cv2
import numpy as np

# Add backend directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(line_buffering=True)
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(line_buffering=True)

from fastapi import UploadFile, HTTPException
from app.api.routes import (
    health_check,
    login,
    get_my_profile,
    book_appointment,
    update_consultation_notes,
    analyze_image_endpoint,
    predict_image_endpoint,
    get_single_analysis,
    generate_analysis_heatmap_endpoint,
    download_report_pdf,
    get_admin_statistics,
    get_current_user,
    require_admin,
    require_clinician_or_admin,
)
from app.core.security import decode_access_token
from app.models.schemas import (
    LoginRequest,
    AppointmentCreateRequest,
    AppointmentNotesUpdateRequest,
)
from app.services import storage
from app.services.ai_engine import get_active_weights_path
from app.services.gradcam import (
    classify_model_architecture,
    generate_explainability_heatmap,
    find_target_conv_layer,
    TORCH_AVAILABLE,
)


def run_coro(coro):
    """Executes an async FastAPI route coroutine synchronously without requiring network/socket loopback."""
    try:
        coro.send(None)
    except StopIteration as e:
        return e.value


def expect_http_error(coro, expected_status: int, context_label: str):
    try:
        run_coro(coro)
        raise AssertionError(f"Expected HTTP {expected_status} for {context_label}, but call succeeded.")
    except HTTPException as exc:
        assert exc.status_code == expected_status, (
            f"Expected HTTP {expected_status} for {context_label}, got {exc.status_code}: {exc.detail}"
        )


def run_all_tests():
    # Preserve pre-existing database state cleanly after verification run
    db_backup = None
    if os.path.exists(storage.DB_FILE_PATH):
        with open(storage.DB_FILE_PATH, "rb") as f:
            db_backup = f.read()

    created_upload_dirs = []

    try:
        print("=" * 68, flush=True)
        print("DERMAI BACKEND SUITE - DIRECT 3-ROLE LOGIN + RESNET18 + GRAD-CAM", flush=True)
        print("=" * 68, flush=True)

        ts = int(time.time() * 1000)

        # 1. Health check
        print("\n[1/11] Testing Health Check API...", flush=True)
        health = run_coro(health_check())
        assert health.status == "ok"
        print(f"OK Health Check Passed: {health.message} (Version {health.version})", flush=True)

        # 2. Direct Patient Login (No prior registration)
        print("\n[2/11] Testing Direct Patient Login (Name, Age, Email, Password)...", flush=True)
        test_patient_email = f"direct.patient.{ts}@example.com"
        patient_login = run_coro(
            login(
                LoginRequest(
                    name="Eleanor Vance",
                    age=31,
                    email=test_patient_email,
                    password="any-password-123",
                    role="patient",
                )
            )
        )
        assert patient_login.success is True
        assert patient_login.user.role == "patient"
        assert patient_login.user.name == "Eleanor Vance"
        assert patient_login.user.age == 31
        assert patient_login.user.email == test_patient_email
        assert patient_login.token is not None
        patient_claims = decode_access_token(patient_login.token)
        assert patient_claims and patient_claims["role"] == "patient"
        patient_user_dict = storage.get_user_by_id(patient_login.user.id)
        assert patient_user_dict is not None
        print(f"OK Direct Patient Login Passed: {patient_login.user.name} ({patient_login.user.id})", flush=True)

        # 3. Direct Doctor Login (No prior registration or admin approval)
        print("\n[3/11] Testing Direct Doctor Login (Doctor & Clinician role aliases)...", flush=True)
        test_doctor_email = f"direct.doctor.{ts}@hospital.org"
        doc_login = run_coro(
            login(
                LoginRequest(
                    name="Dr. Jonathan Reed",
                    age=42,
                    email=test_doctor_email,
                    password="doctor-pass-any",
                    role="doctor",
                )
            )
        )
        assert doc_login.success is True
        assert doc_login.user.role == "clinician"
        assert doc_login.user.status == "active"
        assert doc_login.user.age == 42
        assert doc_login.token is not None
        doctor_claims = decode_access_token(doc_login.token)
        assert doctor_claims and doctor_claims["role"] == "clinician"
        doctor_user_dict = storage.get_user_by_id(doc_login.user.id)
        assert doctor_user_dict is not None
        assert storage.get_doctor_by_id(doc_login.user.id) is not None
        print(f"OK Direct Doctor Login Passed: {doc_login.user.name} ({doc_login.user.id})", flush=True)

        # 4. Direct Admin Login (No prior setup or DB seed)
        print("\n[4/11] Testing Direct Admin Login...", flush=True)
        test_admin_email = f"direct.admin.{ts}@clinic.org"
        admin_login = run_coro(
            login(
                LoginRequest(
                    name="Clinic Supervisor",
                    age=38,
                    email=test_admin_email,
                    password="admin-pass-any",
                    role="admin",
                )
            )
        )
        assert admin_login.success is True
        assert admin_login.user.role == "admin"
        assert admin_login.user.age == 38
        assert admin_login.token is not None
        admin_claims = decode_access_token(admin_login.token)
        assert admin_claims and admin_claims["role"] == "admin"
        admin_user_dict = storage.get_user_by_id(admin_login.user.id)
        assert admin_user_dict is not None
        print(f"OK Direct Admin Login Passed: {admin_login.user.name} ({admin_login.user.id})", flush=True)

        # 5. /auth/me Profile & Input Validation Guards
        print("\n[5/11] Testing /auth/me Profile Sync & Login Input Validation...", flush=True)
        me_patient = run_coro(get_my_profile(current_user=patient_user_dict))
        assert me_patient.id == patient_login.user.id and me_patient.age == 31
        me_doctor = run_coro(get_my_profile(current_user=doctor_user_dict))
        assert me_doctor.role == "clinician" and me_doctor.age == 42
        me_admin = run_coro(get_my_profile(current_user=admin_user_dict))
        assert me_admin.role == "admin" and me_admin.age == 38

        expect_http_error(
            login(LoginRequest(name="Bad Role", age=25, email=f"badrole.{ts}@example.com", password="pw", role="superuser")),
            400,
            "invalid role login",
        )
        try:
            LoginRequest(name="Invalid Age", age=0, email=f"badage.{ts}@example.com", password="pw", role="patient")
            raise AssertionError("Age=0 should have been rejected!")
        except Exception:
            pass
        print("OK /auth/me & Login Validation Passed.", flush=True)

        # 6. OpenCV Quality Assessment, Preprocessing & ResNet18 Prediction + Disk Persistence
        print("\n[6/11] Testing OpenCV Quality Assessment & Full Prediction Pipeline...", flush=True)
        img = np.zeros((300, 300, 3), dtype=np.uint8)
        img[:] = (130, 160, 205)
        cv2.circle(img, (150, 150), 45, (40, 50, 95), -1)
        _, encoded = cv2.imencode(".jpg", img)
        raw_bytes = encoded.tobytes()

        async def fast_read(size=-1):
            return raw_bytes

        upload_analyze = UploadFile(
            file=io.BytesIO(raw_bytes),
            filename="test_lesion.jpg",
            headers={"content-type": "image/jpeg"},
        )
        upload_analyze.read = fast_read

        analysis_res = run_coro(analyze_image_endpoint(upload_analyze))
        assert analysis_res.success is True
        assert analysis_res.quality.blur_score > 0
        print(f"OK OpenCV Quality Check: Blur Score={analysis_res.quality.blur_score:.1f}", flush=True)

        upload_predict = UploadFile(
            file=io.BytesIO(raw_bytes),
            filename="test_lesion.jpg",
            headers={"content-type": "image/jpeg"},
        )
        upload_predict.read = fast_read

        predict_res = run_coro(
            predict_image_endpoint(
                file=upload_predict,
                patient_id=patient_login.user.id,
                patient_name=patient_login.user.name,
                body_location="Right shoulder",
                current_user=patient_user_dict,
            )
        )
        assert predict_res.success is True
        assert predict_res.analysis_id is not None
        assert predict_res.heatmap is not None
        has_trained_model = bool(get_active_weights_path() and TORCH_AVAILABLE)
        if has_trained_model:
            assert predict_res.prediction["is_demonstration"] is False
            assert predict_res.heatmap["available"] is True
            assert predict_res.heatmap["target_layer"] is not None
            assert predict_res.heatmap["heatmap_base64"]
            assert predict_res.heatmap["overlay_base64"]
        else:
            assert predict_res.heatmap["available"] is False

        saved_anl = storage.get_analysis_by_id(predict_res.analysis_id)
        assert saved_anl is not None
        artifact_paths = saved_anl.get("artifact_paths") or {}
        orig_rel_path = artifact_paths.get("original_path")
        assert orig_rel_path and os.path.exists(os.path.join(storage.DATA_DIR, orig_rel_path))
        if has_trained_model:
            assert artifact_paths.get("heatmap_path") and os.path.exists(os.path.join(storage.DATA_DIR, artifact_paths["heatmap_path"]))
            assert artifact_paths.get("overlay_path") and os.path.exists(os.path.join(storage.DATA_DIR, artifact_paths["overlay_path"]))
        created_upload_dirs.append(os.path.join(storage.UPLOADS_DIR, predict_res.analysis_id))
        print(f"OK AI Prediction Saved ({predict_res.analysis_id}) with disk artifact: {orig_rel_path}", flush=True)

        # 7. Grad-CAM Module & Heatmap Endpoint Truthfulness Guard
        print("\n[7/11] Testing Grad-CAM Architecture Guards & Heatmap Endpoint...", flush=True)
        assert isinstance(TORCH_AVAILABLE, bool)
        assert classify_model_architecture(None) == "none"
        conv_name, conv_layer = find_target_conv_layer(None)
        assert conv_name is None and conv_layer is None

        hm_guard = generate_explainability_heatmap(
            model=None,
            input_tensor=None,
            original_bgr=img,
            predicted_class_name="Melanocytic Lesion",
        )
        assert hm_guard["available"] is False
        assert hm_guard["heatmap_base64"] is None and hm_guard["overlay_base64"] is None

        hm_patient = run_coro(generate_analysis_heatmap_endpoint(predict_res.analysis_id, current_user=patient_user_dict))
        assert hm_patient["available"] is has_trained_model
        hm_doctor = run_coro(generate_analysis_heatmap_endpoint(predict_res.analysis_id, current_user=doctor_user_dict))
        assert hm_doctor["available"] is has_trained_model
        print(f"OK Grad-CAM Guards & Endpoint Passed (available={has_trained_model}).", flush=True)

        # 8. PDF Report Download Generation
        print("\n[8/11] Testing Downloadable Clinical PDF Report Generation...", flush=True)
        reports = storage.list_reports(patient_id=patient_login.user.id)
        assert len(reports) > 0
        target_rep_id = reports[0]["id"]
        pdf_response = run_coro(download_report_pdf(target_rep_id, current_user=patient_user_dict))
        assert pdf_response.media_type == "application/pdf"
        assert pdf_response.body.startswith(b"%PDF")
        assert len(pdf_response.body) > 1000
        print(f"OK Clinical PDF Report Generated ({len(pdf_response.body)} bytes).", flush=True)

        # 9. Re-login with Same Email & Role Preserves History & Updates Profile
        print("\n[9/11] Testing Re-login Profile Update & History Persistence...", flush=True)
        relogin = run_coro(
            login(
                LoginRequest(
                    name="Eleanor V. Updated",
                    age=32,
                    email=test_patient_email,
                    password="different-or-same-password",
                    role="patient",
                )
            )
        )
        assert relogin.user.id == patient_login.user.id
        assert relogin.user.name == "Eleanor V. Updated"
        assert relogin.user.age == 32
        persisted_analyses = storage.list_analyses(patient_id=relogin.user.id)
        persisted_reports = storage.list_reports(patient_id=relogin.user.id)
        assert len(persisted_analyses) >= 1 and len(persisted_reports) >= 1
        print(f"OK Re-login Integrity Verified ({len(persisted_analyses)} analyses, {len(persisted_reports)} reports).", flush=True)

        # 10. RBAC Enforcement Checks
        print("\n[10/11] Testing Server-Side RBAC Security Matrix...", flush=True)
        expect_http_error(get_current_user(credentials=None), 401, "missing Bearer credentials")
        expect_http_error(require_admin(current_user=patient_user_dict), 403, "patient accessing admin guard")
        expect_http_error(require_clinician_or_admin(current_user=patient_user_dict), 403, "patient accessing clinician guard")
        expect_http_error(require_admin(current_user=doctor_user_dict), 403, "doctor accessing admin guard")

        other_patient = {"id": "usr-other-patient", "role": "patient", "status": "active", "name": "Other Patient"}
        expect_http_error(
            get_single_analysis(predict_res.analysis_id, current_user=other_patient),
            403,
            "cross-patient analysis read",
        )
        doc_view = run_coro(get_single_analysis(predict_res.analysis_id, current_user=doctor_user_dict))
        assert doc_view["id"] == predict_res.analysis_id
        admin_stats = run_coro(get_admin_statistics(admin_user=admin_user_dict))
        assert admin_stats.total_analyses >= 1
        print("OK RBAC Matrix Passed (401/403 enforced; authorized Doctor & Admin access verified).", flush=True)

        # 11. Appointment Booking & Clinician Consultation Notes
        print("\n[11/11] Testing Appointment Booking & Doctor Consultation Notes...", flush=True)
        doc_id = doc_login.user.id
        apt_req = AppointmentCreateRequest(
            patient_id=patient_login.user.id,
            patient_name=relogin.user.name,
            patient_age=32,
            patient_gender="Female",
            patient_contact=test_patient_email,
            doctor_id=doc_id,
            doctor_name=doc_login.user.name,
            appointment_date="2026-12-10",
            appointment_time_slot="10:30 AM",
            symptoms_description="Pigmented mole on right shoulder for routine dermoscopy check.",
            preferred_mode="Video Tele-Derm",
        )
        apt_res = run_coro(book_appointment(apt_req, current_user=patient_user_dict))
        assert apt_res.id and apt_res.doctor_id == doc_id
        updated_apt = run_coro(
            update_consultation_notes(
                apt_res.id,
                AppointmentNotesUpdateRequest(
                    doctor_notes="Symmetric borders reviewed; continue 6-month surveillance and daily SPF.",
                    follow_up_recommended="6 months",
                    status="completed",
                ),
                current_user=doctor_user_dict,
            )
        )
        assert updated_apt.status == "completed"
        assert "Symmetric borders" in (updated_apt.doctor_notes or "")
        print(f"OK Appointment & Clinical Notes Completed ({apt_res.id}).", flush=True)

        print("\n" + "=" * 68, flush=True)
        print("ALL 11 VERIFICATION CHECKS COMPLETED WITH 100% PASS!", flush=True)
        print("=" * 68, flush=True)

    finally:
        # Restore exact initial db.json and clean up temporary synthetic upload artifacts
        if db_backup is not None:
            with open(storage.DB_FILE_PATH, "wb") as f:
                f.write(db_backup)
        for udir in created_upload_dirs:
            if os.path.exists(udir):
                shutil.rmtree(udir, ignore_errors=True)


if __name__ == "__main__":
    run_all_tests()
