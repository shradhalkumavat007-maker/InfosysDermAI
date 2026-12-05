from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Dict, Any
import re

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")


def validate_email_format(v: str) -> str:
    if not v:
        raise ValueError("Email address cannot be empty.")
    cleaned = v.strip().lower()
    if not EMAIL_REGEX.match(cleaned):
        raise ValueError("Invalid email format. Please enter a valid email address like name@example.com (must include domain such as .com, .in, .org).")
    return cleaned


def validate_mobile_format(v: str) -> str:
    if not v:
        raise ValueError("Mobile phone number is required.")
    cleaned = v.strip()
    if "@" in cleaned:
        raise ValueError("Mobile number cannot contain '@'. You entered an email address into the phone field.")
    digits = re.sub(r"\D", "", cleaned)
    if len(digits) < 7:
        raise ValueError(f"Mobile number must contain at least 7 digits (you provided {len(digits)} digits).")
    if len(digits) > 16:
        raise ValueError(f"Mobile number is too long ({len(digits)} digits). Please enter a standard phone number.")
    return cleaned


# -------------------------------------------------------------
# 1. Health Check
# -------------------------------------------------------------
class HealthCheckResponse(BaseModel):
    status: str
    app: str
    version: str
    message: str


# -------------------------------------------------------------
# 2. Authentication, Registration & RBAC
# -------------------------------------------------------------
class LoginRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    age: int = Field(..., ge=1, le=120)
    email: str
    password: str = Field(..., min_length=1)
    role: str = "patient"

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return validate_email_format(v)


class PatientRegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str
    password: str = Field(..., min_length=8)
    confirm_password: Optional[str] = None
    dob: str
    age: Optional[int] = None
    gender: str
    mobile: str = Field(..., min_length=6, max_length=35)
    medical_history: Optional[str] = "None reported"
    allergies: Optional[str] = "None"
    sun_sensitivity: Optional[str] = "Fitzpatrick Type II"

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return validate_email_format(v)

    @field_validator("mobile")
    @classmethod
    def check_mobile(cls, v: str) -> str:
        return validate_mobile_format(v)


# Backward-compatible alias
RegisterRequest = PatientRegisterRequest


class DoctorRegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str
    password: str = Field(..., min_length=8)
    confirm_password: Optional[str] = None
    medical_registration_number: str = Field(..., min_length=3)
    qualification: str = Field(..., min_length=2)
    specialization: str = Field(..., min_length=2)
    experience_years: int = Field(..., ge=0, le=70)
    mobile: str = Field(..., min_length=6, max_length=35)
    bio: Optional[str] = None
    consultation_fee: Optional[str] = "$60 (Tele-Derm)"

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return validate_email_format(v)

    @field_validator("mobile")
    @classmethod
    def check_mobile(cls, v: str) -> str:
        return validate_mobile_format(v)


class DoctorApprovalRequest(BaseModel):
    status: str  # "approved" or "rejected"
    admin_notes: Optional[str] = None


class AdminSetupRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str
    password: str = Field(..., min_length=8)
    confirm_password: Optional[str] = None
    mobile: str = Field(..., min_length=6, max_length=35)
    setup_key: Optional[str] = None

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return validate_email_format(v)

    @field_validator("mobile")
    @classmethod
    def check_mobile(cls, v: str) -> str:
        return validate_mobile_format(v)


class ForgotPasswordRequest(BaseModel):
    email: str

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return validate_email_format(v)


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=8)
    confirm_password: Optional[str] = None


class EmailVerificationSendRequest(BaseModel):
    email: str

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return validate_email_format(v)


class EmailVerificationConfirmRequest(BaseModel):
    email: str
    code: str = Field(..., min_length=4, max_length=10)

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return validate_email_format(v)


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    status: str = "active"  # "active", "pending_approval", "rejected"
    email_verified: Optional[bool] = True
    dob: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    contact: Optional[str] = None
    mobile: Optional[str] = None
    medical_history: Optional[str] = None
    allergies: Optional[str] = None
    sun_sensitivity: Optional[str] = None
    specialty: Optional[str] = None
    medical_registration_number: Optional[str] = None
    qualification: Optional[str] = None
    experience_years: Optional[int] = None
    consultation_fee: Optional[str] = None
    bio: Optional[str] = None
    created_at: Optional[str] = None


class AuthResponse(BaseModel):
    success: bool
    message: str
    user: Optional[UserResponse] = None
    token: Optional[str] = None


# -------------------------------------------------------------
# 3. Doctor Directory & Profile
# -------------------------------------------------------------
class DoctorResponse(BaseModel):
    id: str
    name: str
    email: Optional[str] = None
    role: str = "clinician"
    status: str = "active"  # "active", "pending_approval", "rejected"
    specialty: str
    qualifications: str
    experience_years: int
    rating: float = 4.9
    consultation_fee: str
    bio: str
    avatar_initials: str
    available_days: List[str]
    available_slots: List[str]
    medical_registration_number: Optional[str] = None
    mobile: Optional[str] = None


# -------------------------------------------------------------
# 4. Appointment Schemas
# -------------------------------------------------------------
class AppointmentCreateRequest(BaseModel):
    patient_id: str
    patient_name: str
    patient_age: int
    patient_gender: str
    patient_contact: str
    doctor_id: str
    doctor_name: str
    appointment_date: str
    appointment_time_slot: str
    symptoms_description: str
    preferred_mode: Optional[str] = "Tele-Derm Video Consultation"


class AppointmentNotesUpdateRequest(BaseModel):
    doctor_notes: str
    follow_up_recommended: Optional[str] = "None"
    status: Optional[str] = "completed"


class AppointmentResponse(BaseModel):
    id: str
    patient_id: str
    patient_name: str
    patient_age: int
    patient_gender: str
    patient_contact: str
    doctor_id: str
    doctor_name: str
    appointment_date: str
    appointment_time_slot: str
    symptoms_description: str
    preferred_mode: str
    status: str
    doctor_notes: Optional[str] = None
    follow_up_recommended: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


# -------------------------------------------------------------
# 5. Quality & AI Preprocessing & Prediction Schemas
# -------------------------------------------------------------
class ImageMetadata(BaseModel):
    filename: str
    content_type: str
    width: int
    height: int
    size_bytes: int


class QualityMetrics(BaseModel):
    blur_score: float
    is_blurry: bool
    brightness_score: float
    brightness_status: str
    contrast_score: float
    clarity_status: str
    overall_quality: str
    recommendations: List[str]


class PreprocessingDetails(BaseModel):
    target_size: List[int]
    color_space: str
    normalized: bool


class ImageAnalysisResponse(BaseModel):
    success: bool
    message: str
    metadata: ImageMetadata
    quality: QualityMetrics
    preprocessing: PreprocessingDetails
    preview_base64: Optional[str] = None


class DiseasePredictionResponse(BaseModel):
    success: bool
    message: str
    metadata: ImageMetadata
    quality: QualityMetrics
    prediction: Dict[str, Any]
    preview_base64: Optional[str] = None
    heatmap: Optional[Dict[str, Any]] = None
    analysis_id: Optional[str] = None


# -------------------------------------------------------------
# 6. Disease Knowledge
# -------------------------------------------------------------
class DiseaseInfoItem(BaseModel):
    id: str
    name: str
    category: str
    risk_level: str
    overview: str
    symptoms: List[str]
    risk_factors: List[str]
    safe_precautions: List[str]
    when_to_see_doctor: List[str]
    medical_disclaimer: str


# -------------------------------------------------------------
# 7. Clinical Report
# -------------------------------------------------------------
class ReportResponse(BaseModel):
    id: str
    analysis_id: Optional[str] = None
    patient_id: Optional[str] = None
    patient_name: str
    patient_age: Optional[int] = None
    patient_gender: Optional[str] = None
    body_location: Optional[str] = "Unspecified"
    primary_diagnosis: str
    confidence: float
    risk_level: str
    status: str
    clinician_notes: Optional[str] = None
    summary: Optional[str] = None
    created_at: Optional[str] = None
    generated_at: Optional[str] = None


# -------------------------------------------------------------
# 8. Notifications
# -------------------------------------------------------------
class NotificationItem(BaseModel):
    id: str
    user_id: str
    role: str
    type: str
    title: str
    message: str
    timestamp: str
    read: bool


# -------------------------------------------------------------
# 9. Admin Dashboard Metrics
# -------------------------------------------------------------
class AdminStatsResponse(BaseModel):
    total_users: int
    total_patients: int
    total_doctors: int
    pending_doctor_approvals: int = 0
    total_appointments: int
    completed_appointments: int
    pending_appointments: int
    total_analyses: int
    total_reports: int
    system_status: str
    database_backend: str
    server_time: str
