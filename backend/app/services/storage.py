import hmac
import json
import os
import base64
import threading
from datetime import datetime
from typing import Dict, Any, List, Optional, Tuple
from app.core.config import settings
from app.core.security import hash_password

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
DB_FILE_PATH = os.path.join(DATA_DIR, "db.json")
UPLOADS_DIR = os.path.join(DATA_DIR, "uploads")
_db_lock = threading.RLock()

DEFAULT_DOCTORS = [
    {
        "id": "DOC-101",
        "name": "Dr. Priya Shah, MD",
        "email": None,
        "role": "clinician",
        "status": "active",
        "specialty": "Dermatology & Dermatopathology",
        "qualifications": "MD Dermatology, Board Certified, Stanford Dermoscopy Fellow",
        "experience_years": 12,
        "rating": 4.9,
        "consultation_fee": "$60 (Tele-Derm)",
        "bio": "Specializes in early melanocytic lesion detection, dermoscopy imaging, and complex inflammatory skin conditions.",
        "avatar_initials": "PS",
        "available_days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        "available_slots": ["09:00 AM", "10:30 AM", "01:30 PM", "03:00 PM", "04:30 PM"],
        "medical_registration_number": "MED-REG-48921",
        "mobile": "+1 (555) 345-6789"
    },
    {
        "id": "DOC-102",
        "name": "Dr. Marcus Chen, MD",
        "email": None,
        "role": "clinician",
        "status": "active",
        "specialty": "Skin Cancer & Surgical Dermatology",
        "qualifications": "MD, FAAD, Mayo Clinic Skin Oncology Specialist",
        "experience_years": 15,
        "rating": 4.95,
        "consultation_fee": "$75 (Tele-Derm)",
        "bio": "Expert in non-melanoma skin cancers (BCC/SCC), dysplastic nevi monitoring, and high-risk lesion surveillance.",
        "avatar_initials": "MC",
        "available_days": ["Monday", "Wednesday", "Friday"],
        "available_slots": ["10:00 AM", "11:30 AM", "02:00 PM", "03:30 PM"],
        "medical_registration_number": "MED-REG-39012",
        "mobile": "+1 (555) 456-1122"
    },
    {
        "id": "DOC-103",
        "name": "Dr. Sarah Al-Mansoor, MD",
        "email": None,
        "role": "clinician",
        "status": "active",
        "specialty": "Pediatric & General Dermatology",
        "qualifications": "MD Dermatology, Johns Hopkins Clinical Fellow",
        "experience_years": 9,
        "rating": 4.88,
        "consultation_fee": "$55 (Tele-Derm)",
        "bio": "Focused on atopic dermatitis, eczema, psoriasis, benign moles, and adolescent dermatological wellness.",
        "avatar_initials": "SA",
        "available_days": ["Tuesday", "Thursday", "Saturday"],
        "available_slots": ["09:30 AM", "11:00 AM", "01:00 PM", "02:30 PM", "04:00 PM"],
        "medical_registration_number": "MED-REG-71204",
        "mobile": "+1 (555) 567-3344"
    }
]

DEFAULT_APPOINTMENTS = []

DEFAULT_NOTIFICATIONS = [
    {
        "id": "NOTIF-001",
        "user_id": "all",
        "role": "all",
        "type": "info",
        "title": "Welcome to DermAI Clinical Platform",
        "message": "AI diagnostic assistance is enabled for research & quality check. Always consult a dermatologist.",
        "timestamp": "2026-11-07 09:00:00",
        "read": False
    }
]


def _init_db_structure(data: Dict[str, Any]) -> Tuple[Dict[str, Any], bool]:
    """Ensures required collections exist without injecting predefined demo user logins."""
    updated = False
    if "cases" not in data:
        data["cases"] = {}
        updated = True
    if "analyses" not in data:
        data["analyses"] = {}
        updated = True
    if "reports" not in data:
        data["reports"] = {}
        updated = True
    if "users" not in data:
        data["users"] = {}
        updated = True
    if "doctors" not in data:
        data["doctors"] = {d["id"]: d for d in DEFAULT_DOCTORS}
        updated = True
    if "appointments" not in data:
        data["appointments"] = {a["id"]: a for a in DEFAULT_APPOINTMENTS}
        updated = True
    if "notifications" not in data:
        data["notifications"] = {n["id"]: n for n in DEFAULT_NOTIFICATIONS}
        updated = True

    # Ensure all doctors have status
    for doc in data.get("doctors", {}).values():
        if "status" not in doc:
            doc["status"] = "active"
            updated = True

    # Ensure all users have status (never auto-assign predefined passwords)
    for u in data.get("users", {}).values():
        if "status" not in u:
            u["status"] = "active"
            updated = True

    return data, updated


def load_db() -> Dict[str, Any]:
    """Loads database content safely with file lock."""
    with _db_lock:
        os.makedirs(os.path.dirname(DB_FILE_PATH), exist_ok=True)
        if not os.path.exists(DB_FILE_PATH):
            data, _ = _init_db_structure({})
            with open(DB_FILE_PATH, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
            return data

        try:
            with open(DB_FILE_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception:
            data = {}

        data, updated = _init_db_structure(data)
        if updated:
            with open(DB_FILE_PATH, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
        return data


def save_db(data: Dict[str, Any]) -> None:
    """Saves database state atomically with file lock."""
    with _db_lock:
        os.makedirs(os.path.dirname(DB_FILE_PATH), exist_ok=True)
        temp_path = f"{DB_FILE_PATH}.tmp"
        with open(temp_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        os.replace(temp_path, DB_FILE_PATH)


# -------------------------------------------------------------
# User Management & Authentication Storage
# -------------------------------------------------------------
def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    db = load_db()
    for user in db.get("users", {}).values():
        if user.get("email", "").lower() == email.strip().lower():
            return user
    return None


def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    db = load_db()
    return db.get("users", {}).get(user_id)


def has_admin_user() -> bool:
    """Returns True if at least one active administrator account exists."""
    db = load_db()
    return any(
        u.get("role") == "admin" and u.get("status", "active") == "active"
        for u in db.get("users", {}).values()
    )


def create_admin_account_safe(
    user_data: Dict[str, Any],
    setup_key: Optional[str] = None,
    authorized_admin: Optional[Dict[str, Any]] = None,
) -> Tuple[Optional[Dict[str, Any]], Optional[str], int]:
    """
    Atomically provisions an Administrator account under _db_lock:
    - If an ADMIN_SETUP_KEY is configured in environment, verifies it via hmac.compare_digest.
    - First-time bootstrap is permitted without auth token ONLY when zero active admins exist.
    - Once an admin exists, creation is restricted strictly to an already-authenticated active admin.
    """
    with _db_lock:
        db = load_db()
        email_clean = user_data.get("email", "").strip().lower()
        for existing in db.get("users", {}).values():
            if existing.get("email", "").strip().lower() == email_clean:
                return None, f"An account with email '{email_clean}' already exists. Please sign in instead.", 400

        admin_exists = any(
            u.get("role") == "admin" and u.get("status", "active") == "active"
            for u in db.get("users", {}).values()
        )
        configured_key = (getattr(settings, "ADMIN_SETUP_KEY", "") or "").strip()

        if configured_key:
            provided_key = (setup_key or "").strip()
            if not provided_key or not hmac.compare_digest(provided_key, configured_key):
                return None, "Invalid or missing administrator setup key.", 403

        if admin_exists:
            is_valid_admin = bool(
                authorized_admin
                and authorized_admin.get("role") == "admin"
                and authorized_admin.get("status", "active") == "active"
            )
            if not is_valid_admin:
                return (
                    None,
                    "An Administrator account is already configured. Public admin registration is locked; an existing Administrator must sign in to add another.",
                    403,
                )

        admin_id = f"usr-admin-{int(datetime.now().timestamp() * 1000)}"
        user_data["id"] = admin_id
        user_data["role"] = "admin"
        user_data["status"] = "active"
        user_data["created_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        db["users"][admin_id] = user_data
        save_db(db)
        return user_data, None, 200


def upsert_direct_login_user(name: str, age: int, email: str, role: str, password_hash: str) -> Dict[str, Any]:
    """
    Creates or updates a user record directly on login with Name, Age, Email, Password, and Role
    without requiring prior database registration or approval steps.
    """
    with _db_lock:
        db = load_db()
        email_clean = email.strip().lower()
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        existing = None
        for u in db.get("users", {}).values():
            if u.get("email", "").strip().lower() == email_clean and u.get("role") == role:
                existing = u
                break

        if existing:
            existing["name"] = name.strip()
            existing["age"] = int(age)
            existing["password_hash"] = password_hash
            existing["status"] = "active"
            existing["updated_at"] = now_str
            user_record = existing
        else:
            prefix = "DOC" if role == "clinician" else ("ADM" if role == "admin" else "USR")
            user_id = f"{prefix}-{int(datetime.now().timestamp() * 1000) % 1000000:06d}"
            user_record = {
                "id": user_id,
                "name": name.strip(),
                "email": email_clean,
                "role": role,
                "status": "active",
                "age": int(age),
                "password_hash": password_hash,
                "created_at": now_str,
            }
            if role == "clinician":
                user_record["specialty"] = "Dermatology"
                user_record["qualification"] = "MD Dermatology"
            db["users"][user_id] = user_record

        if role == "clinician":
            initials = "".join([p[0] for p in name.strip().split() if p])[:2].upper() or "DR"
            doc_id = user_record["id"]
            if doc_id not in db.get("doctors", {}):
                db["doctors"][doc_id] = {
                    "id": doc_id,
                    "name": name.strip(),
                    "email": email_clean,
                    "role": "clinician",
                    "status": "active",
                    "specialty": "General & Clinical Dermatology",
                    "qualifications": "MD Dermatology",
                    "experience_years": 5,
                    "rating": 4.9,
                    "consultation_fee": "$60 (Tele-Derm)",
                    "bio": "Dermatology specialist on DermAI.",
                    "avatar_initials": initials,
                    "available_days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                    "available_slots": ["09:00 AM", "11:00 AM", "02:00 PM", "04:00 PM"],
                }

        save_db(db)
        return user_record


def create_user(user_data: Dict[str, Any]) -> Dict[str, Any]:
    db = load_db()
    user_id = user_data.get("id") or f"usr-{int(datetime.now().timestamp() * 1000)}"
    user_data["id"] = user_id
    user_data["created_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    db["users"][user_id] = user_data
    save_db(db)
    return user_data


def update_user(user_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    db = load_db()
    user = db.get("users", {}).get(user_id)
    if not user:
        return None
    user.update(updates)
    user["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    save_db(db)
    return user


def list_users(role: Optional[str] = None) -> List[Dict[str, Any]]:
    db = load_db()
    users = list(db.get("users", {}).values())
    if role:
        users = [u for u in users if u.get("role") == role]
    return sorted(users, key=lambda x: x.get("created_at", ""), reverse=True)


# -------------------------------------------------------------
# Password Reset Handling
# -------------------------------------------------------------
def save_password_reset_token(email: str, token: str, expiry_timestamp: float) -> bool:
    db = load_db()
    for user in db.get("users", {}).values():
        if user.get("email", "").lower() == email.strip().lower():
            user["reset_token"] = token
            user["reset_token_expires"] = expiry_timestamp
            save_db(db)
            return True
    return False


def get_user_by_reset_token(token: str) -> Optional[Dict[str, Any]]:
    db = load_db()
    now = datetime.now().timestamp()
    for user in db.get("users", {}).values():
        if user.get("reset_token") == token:
            expires = user.get("reset_token_expires", 0)
            if expires >= now:
                return user
    return None


def reset_password_with_token(token: str, new_password_hash: str) -> bool:
    db = load_db()
    now = datetime.now().timestamp()
    for user in db.get("users", {}).values():
        if user.get("reset_token") == token:
            expires = user.get("reset_token_expires", 0)
            if expires >= now:
                user["password_hash"] = new_password_hash
                user.pop("reset_token", None)
                user.pop("reset_token_expires", None)
                user["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                save_db(db)
                return True
    return False


def save_email_verification_code(email: str, code: str, expiry_timestamp: float) -> None:
    """Stores a temporary email verification OTP code for pre-registration or account verification."""
    db = load_db()
    if "email_verifications" not in db:
        db["email_verifications"] = {}
    db["email_verifications"][email.strip().lower()] = {
        "code": code,
        "expires": expiry_timestamp,
        "verified": False,
    }
    save_db(db)


def verify_email_code(email: str, code: str) -> bool:
    """Verifies a 6-digit OTP code for an email address."""
    db = load_db()
    verifs = db.get("email_verifications", {})
    rec = verifs.get(email.strip().lower())
    if not rec:
        return False
    if rec.get("expires", 0) < datetime.now().timestamp():
        return False
    if str(rec.get("code", "")).strip() == str(code).strip():
        rec["verified"] = True
        rec["verified_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        # Also mark user email_verified if user exists
        for user in db.get("users", {}).values():
            if user.get("email", "").lower() == email.strip().lower():
                user["email_verified"] = True
        save_db(db)
        return True
    return False


def is_email_verified(email: str) -> bool:
    db = load_db()
    rec = db.get("email_verifications", {}).get(email.strip().lower())
    return bool(rec and rec.get("verified"))


# -------------------------------------------------------------
# Doctor Management & Approval Flow
# -------------------------------------------------------------
def list_doctors(include_pending: bool = False) -> List[Dict[str, Any]]:
    db = load_db()
    docs = list(db.get("doctors", {}).values())
    if not include_pending:
        docs = [d for d in docs if d.get("status") == "active"]
    return sorted(docs, key=lambda x: x.get("name", ""))


def list_pending_doctors() -> List[Dict[str, Any]]:
    db = load_db()
    docs = list(db.get("doctors", {}).values())
    return [d for d in docs if d.get("status") == "pending_approval"]


def get_doctor_by_id(doctor_id: str) -> Optional[Dict[str, Any]]:
    db = load_db()
    return db.get("doctors", {}).get(doctor_id)


def save_doctor(doctor_data: Dict[str, Any]) -> Dict[str, Any]:
    db = load_db()
    doc_id = doctor_data.get("id") or f"DOC-{int(datetime.now().timestamp() * 1000)}"
    doctor_data["id"] = doc_id
    if "status" not in doctor_data:
        doctor_data["status"] = "pending_approval"
    db["doctors"][doc_id] = doctor_data
    save_db(db)
    return doctor_data


def approve_doctor(doctor_id: str, admin_notes: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Admin approves a doctor's registration and enables doctor portal access."""
    db = load_db()
    doctor = db.get("doctors", {}).get(doctor_id)
    if not doctor:
        return None

    doctor["status"] = "active"
    doctor["approved_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    if admin_notes:
        doctor["admin_notes"] = admin_notes

    # Synchronize corresponding user account
    doc_email = doctor.get("email", "").lower()
    for user in db.get("users", {}).values():
        if user.get("email", "").lower() == doc_email or user.get("id") == doctor_id:
            user["status"] = "active"
            user["specialty"] = doctor.get("specialty")
            user["medical_registration_number"] = doctor.get("medical_registration_number")

    # Add notification for the doctor
    notif_id = f"NOTIF-{int(datetime.now().timestamp() * 1000)}"
    db["notifications"][notif_id] = {
        "id": notif_id,
        "user_id": doctor.get("id", "all"),
        "role": "clinician",
        "type": "success",
        "title": "Medical Credentials Approved",
        "message": "Your doctor registration has been approved by the Medical Administrator. You now have full access to patient records, consultation tools, and appointments.",
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "read": False
    }

    save_db(db)
    return doctor


def reject_doctor(doctor_id: str, admin_notes: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Admin rejects a doctor's registration application."""
    db = load_db()
    doctor = db.get("doctors", {}).get(doctor_id)
    if not doctor:
        return None

    doctor["status"] = "rejected"
    doctor["rejected_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    if admin_notes:
        doctor["admin_notes"] = admin_notes

    doc_email = doctor.get("email", "").lower()
    for user in db.get("users", {}).values():
        if user.get("email", "").lower() == doc_email or user.get("id") == doctor_id:
            user["status"] = "rejected"

    notif_id = f"NOTIF-{int(datetime.now().timestamp() * 1000)}"
    db["notifications"][notif_id] = {
        "id": notif_id,
        "user_id": doctor.get("id", "all"),
        "role": "clinician",
        "type": "error",
        "title": "Doctor Application Status Update",
        "message": f"Your doctor application could not be verified at this time. Note: {admin_notes or 'Please contact clinic administration.'}",
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "read": False
    }

    save_db(db)
    return doctor


# -------------------------------------------------------------
# Appointment Management
# -------------------------------------------------------------
def list_appointments(
    patient_id: Optional[str] = None,
    doctor_id: Optional[str] = None,
    status: Optional[str] = None
) -> List[Dict[str, Any]]:
    db = load_db()
    apts = list(db.get("appointments", {}).values())
    if patient_id:
        apts = [a for a in apts if a.get("patient_id") == patient_id]
    if doctor_id:
        apts = [a for a in apts if a.get("doctor_id") == doctor_id]
    if status:
        apts = [a for a in apts if a.get("status") == status]
    return sorted(apts, key=lambda x: x.get("created_at", ""), reverse=True)


def get_appointment_by_id(apt_id: str) -> Optional[Dict[str, Any]]:
    db = load_db()
    return db.get("appointments", {}).get(apt_id)


def create_appointment(apt_data: Dict[str, Any]) -> Dict[str, Any]:
    db = load_db()
    apt_id = apt_data.get("id") or f"APT-{datetime.now().strftime('%Y')}-{int(datetime.now().timestamp()) % 100000:05d}"
    apt_data["id"] = apt_id
    apt_data["status"] = apt_data.get("status", "confirmed")
    apt_data["created_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    db["appointments"][apt_id] = apt_data

    # Add notification for the doctor
    notif_id = f"NOTIF-{int(datetime.now().timestamp() * 1000)}"
    db["notifications"][notif_id] = {
        "id": notif_id,
        "user_id": apt_data.get("doctor_id", "all"),
        "role": "clinician",
        "type": "info",
        "title": "New Appointment Booked",
        "message": f"{apt_data.get('patient_name')} booked an appointment for {apt_data.get('appointment_date')} at {apt_data.get('appointment_time_slot')}.",
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "read": False
    }

    save_db(db)
    return apt_data


def update_appointment_notes(
    apt_id: str,
    doctor_notes: str,
    follow_up_recommended: Optional[str] = None,
    new_status: str = "completed"
) -> Optional[Dict[str, Any]]:
    db = load_db()
    apt = db.get("appointments", {}).get(apt_id)
    if not apt:
        return None
    apt["doctor_notes"] = doctor_notes
    if follow_up_recommended is not None:
        apt["follow_up_recommended"] = follow_up_recommended
    apt["status"] = new_status
    apt["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    # Notify patient
    notif_id = f"NOTIF-{int(datetime.now().timestamp() * 1000)}"
    db["notifications"][notif_id] = {
        "id": notif_id,
        "user_id": apt.get("patient_id", "all"),
        "role": "patient",
        "type": "success",
        "title": "Doctor Consultation Notes Updated",
        "message": f"Dr. {apt.get('doctor_name')} completed your consultation notes for your appointment on {apt.get('appointment_date')}.",
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "read": False
    }

    save_db(db)
    return apt


# -------------------------------------------------------------
# Skin Analyses & Case Management
# -------------------------------------------------------------
def list_analyses(patient_id: Optional[str] = None) -> List[Dict[str, Any]]:
    db = load_db()
    analyses = list(db.get("analyses", {}).values())
    if patient_id:
        analyses = [a for a in analyses if a.get("patient_id") == patient_id]
    return sorted(analyses, key=lambda x: x.get("created_at", ""), reverse=True)


def get_analysis_by_id(analysis_id: str) -> Optional[Dict[str, Any]]:
    db = load_db()
    return db.get("analyses", {}).get(analysis_id)


def save_analysis_artifacts(
    analysis_id: str,
    original_bytes: Optional[bytes] = None,
    original_filename: str = "scan.png",
    heatmap: Optional[Dict[str, Any]] = None,
) -> Dict[str, str]:
    """
    Persists uploaded image bytes and (when available) authentic Grad-CAM PNGs
    under backend/app/data/uploads/<analysis_id>/ (mounted in Docker volume).
    """
    artifact_paths: Dict[str, str] = {}
    safe_dir = os.path.join(UPLOADS_DIR, analysis_id)
    os.makedirs(safe_dir, exist_ok=True)

    if original_bytes:
        ext = os.path.splitext(original_filename)[1].lower()
        if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
            ext = ".png"
        orig_path = os.path.join(safe_dir, f"original{ext}")
        with open(orig_path, "wb") as f:
            f.write(original_bytes)
        artifact_paths["original_path"] = os.path.relpath(orig_path, DATA_DIR).replace("\\", "/")

    if heatmap and heatmap.get("available"):
        for key, fname in [("heatmap_base64", "heatmap.png"), ("overlay_base64", "overlay.png")]:
            b64_val = heatmap.get(key)
            if b64_val:
                try:
                    raw_b64 = b64_val.split(",", 1)[1] if "," in b64_val else b64_val
                    raw = base64.b64decode(raw_b64)
                    out_path = os.path.join(safe_dir, fname)
                    with open(out_path, "wb") as f:
                        f.write(raw)
                    artifact_paths[key.replace("_base64", "_path")] = os.path.relpath(out_path, DATA_DIR).replace("\\", "/")
                except Exception:
                    pass
    return artifact_paths


def update_analysis(analysis_id: str, patch: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    db = load_db()
    anl = db.get("analyses", {}).get(analysis_id)
    if not anl:
        return None
    anl.update(patch)
    anl["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    save_db(db)
    return anl


def save_analysis(analysis_data: Dict[str, Any]) -> Dict[str, Any]:
    db = load_db()
    anl_id = analysis_data.get("id") or f"ANL-{datetime.now().strftime('%Y')}-{int(datetime.now().timestamp() * 1000) % 100000:05d}"
    analysis_data["id"] = anl_id
    analysis_data["created_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    db["analyses"][anl_id] = analysis_data

    # Also automatically create or link a Report entry
    rep_id = f"REP-{datetime.now().strftime('%Y')}-{int(datetime.now().timestamp() * 1000) % 100000:05d}"
    db["reports"][rep_id] = {
        "id": rep_id,
        "analysis_id": anl_id,
        "patient_id": analysis_data.get("patient_id", "usr-patient-01"),
        "patient_name": analysis_data.get("patient_name", "Anonymous Patient"),
        "patient_age": analysis_data.get("patient_age"),
        "patient_gender": analysis_data.get("patient_gender"),
        "body_location": analysis_data.get("body_location", "Skin Lesion"),
        "primary_diagnosis": analysis_data.get("prediction", {}).get("predicted_class", "Benign Evaluation"),
        "confidence": analysis_data.get("prediction", {}).get("confidence", 0.90),
        "risk_level": analysis_data.get("prediction", {}).get("risk_level", "low"),
        "status": "completed",
        "clinician_notes": analysis_data.get("prediction", {}).get("recommendation", "Automated dermoscopy feature assessment completed. Clinical confirmation recommended."),
        "summary": analysis_data.get("prediction", {}).get("summary", "Contour and color uniformity evaluation completed."),
        "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }

    save_db(db)
    return analysis_data


# -------------------------------------------------------------
# Reports Management
# -------------------------------------------------------------
def list_reports(patient_id: Optional[str] = None) -> List[Dict[str, Any]]:
    db = load_db()
    reports = list(db.get("reports", {}).values())
    if patient_id:
        reports = [r for r in reports if r.get("patient_id") == patient_id]
    return sorted(reports, key=lambda x: x.get("created_at", x.get("generated_at", "")), reverse=True)


def get_report_by_id(report_id: str) -> Optional[Dict[str, Any]]:
    db = load_db()
    return db.get("reports", {}).get(report_id)


# -------------------------------------------------------------
# Notifications Management
# -------------------------------------------------------------
def list_notifications(user_id: Optional[str] = None, role: Optional[str] = None) -> List[Dict[str, Any]]:
    db = load_db()
    notifs = list(db.get("notifications", {}).values())
    if user_id or role:
        notifs = [
            n for n in notifs
            if n.get("user_id") == "all"
            or (user_id and n.get("user_id") == user_id)
            or (role and n.get("role") in [role, "all"])
        ]
    return sorted(notifs, key=lambda x: x.get("timestamp", ""), reverse=True)


def get_notification_by_id(notif_id: str) -> Optional[Dict[str, Any]]:
    db = load_db()
    return db.get("notifications", {}).get(notif_id)


def mark_notification_read(notif_id: str) -> bool:
    db = load_db()
    if notif_id in db.get("notifications", {}):
        db["notifications"][notif_id]["read"] = True
        save_db(db)
        return True
    return False


# -------------------------------------------------------------
# Admin Metrics
# -------------------------------------------------------------
def get_admin_metrics() -> Dict[str, Any]:
    db = load_db()
    users = list(db.get("users", {}).values())
    patients = [u for u in users if u.get("role") == "patient"]
    all_doctors = list(db.get("doctors", {}).values())
    active_doctors = [d for d in all_doctors if d.get("status") == "active"]
    pending_doctors = [d for d in all_doctors if d.get("status") == "pending_approval"]
    appointments = list(db.get("appointments", {}).values())
    analyses = list(db.get("analyses", {}).values())
    reports = list(db.get("reports", {}).values())

    completed_apts = [a for a in appointments if a.get("status") == "completed"]
    pending_apts = [a for a in appointments if a.get("status") in ["pending", "confirmed"]]

    return {
        "total_users": len(users),
        "total_patients": len(patients),
        "total_doctors": len(active_doctors),
        "pending_doctor_approvals": len(pending_doctors),
        "total_appointments": len(appointments),
        "completed_appointments": len(completed_apts),
        "pending_appointments": len(pending_apts),
        "total_analyses": len(analyses),
        "total_reports": len(reports),
        "system_status": "Healthy / Operational",
        "database_backend": "Atomic File Store (PBKDF2 Hashed & Thread-Safe)",
        "server_time": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }
