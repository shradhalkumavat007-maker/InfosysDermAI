# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 07: Database Design Specification

---

### 1. Data Model Overview

DermAI utilizes a high-reliability, thread-safe, atomic document persistence engine backed by JSON storage (`backend/app/data/db.json`) protected by re-entrant mutex locks (`threading.RLock`). All write operations are executed atomically via temporary file replacement (`.tmp` write followed by `os.replace`), preventing partial writes or database corruption.

---

### 2. Entity-Relationship Model (ERD)

```mermaid
erDiagram
    USERS ||--o{ APPOINTMENTS : "books/receives"
    USERS ||--o{ ANALYSES : "submits"
    USERS ||--o{ NOTIFICATIONS : "receives"
    DOCTORS ||--o{ APPOINTMENTS : "conducts"
    ANALYSES ||--|| REPORTS : "generates"

    USERS {
        string id PK
        string name
        string email UK
        string password_hash
        string role
        string status
        string dob
        int age
        string gender
        string mobile
        string medical_history
        string allergies
        string sun_sensitivity
        string medical_registration_number
        string qualification
        string specialty
        int experience_years
        string created_at
    }

    DOCTORS {
        string id PK
        string name
        string email
        string role
        string status
        string specialty
        string qualifications
        string medical_registration_number
        int experience_years
        float rating
        string consultation_fee
        string bio
        string avatar_initials
        string mobile
        string available_days
        string available_slots
    }

    APPOINTMENTS {
        string id PK
        string patient_id FK
        string patient_name
        int patient_age
        string patient_gender
        string patient_contact
        string doctor_id FK
        string doctor_name
        string appointment_date
        string appointment_time_slot
        string symptoms_description
        string preferred_mode
        string status
        string doctor_notes
        string follow_up_recommended
        string created_at
        string updated_at
    }

    ANALYSES {
        string id PK
        string patient_id FK
        string patient_name
        string body_location
        string image_filename
        string image_preview_base64
        json quality_metrics
        json prediction
        string created_at
    }

    REPORTS {
        string id PK
        string analysis_id FK
        string patient_id FK
        string patient_name
        string body_location
        string primary_diagnosis
        float confidence
        string risk_level
        string status
        string clinician_notes
        string summary
        string created_at
    }

    NOTIFICATIONS {
        string id PK
        string user_id
        string role
        string type
        string title
        string message
        string timestamp
        boolean read
    }
```

---

### 3. Collection Schemas & Data Dictionary

#### 3.1 Collection: `users`
Stores all registered identities across Patient, Clinician, and Administrator roles.

| Field Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | String | PK, Required | Unique identifier (e.g., `usr-patient-01`, `DOC-101`) |
| `name` | String | Required | Full legal name |
| `email` | String | Unique, Indexed | Cleaned lower-case email address |
| `password_hash` | String | Required | Salted PBKDF2-SHA256 hash (`pbkdf2_sha256$100000$salt$key`) |
| `role` | String | Enum | `'patient'`, `'clinician'`, `'admin'` |
| `status` | String | Enum | `'active'`, `'pending_approval'`, `'rejected'` |
| `dob` | String | YYYY-MM-DD | Patient Date of Birth |
| `age` | Integer | $\ge 0$ | Automatically calculated age in years |
| `gender` | String | Optional | Biological gender |
| `contact` / `mobile` | String | Required | Primary phone / mobile number |
| `medical_history` | String | Optional | Past dermatological and familial conditions |
| `allergies` | String | Optional | Known drug/substance allergies |
| `sun_sensitivity` | String | Optional | Fitzpatrick phototype classification |
| `medical_registration_number` | String | Doctors only | State / National Medical Council license number |
| `qualification` | String | Doctors only | Medical degree credentials (e.g., MD, FAAD) |
| `specialty` | String | Doctors only | Specific field of dermatological practice |
| `experience_years` | Integer | Doctors only | Completed years of clinical practice |
| `reset_token` | String | Nullable | One-time cryptorandom password reset token |
| `reset_token_expires` | Float | Nullable | Unix epoch expiration timestamp for reset token |
| `created_at` | String | YYYY-MM-DD HH:MM:SS | Account creation timestamp |

---

#### 3.2 Collection: `doctors`
Maintains doctor profile records, available scheduling slots, and administrative approval tracking.

| Field Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | String | PK, Required | Doctor record ID (e.g., `DOC-101`) |
| `name` | String | Required | Full legal clinician name |
| `email` | String | Required | Professional medical email |
| `status` | String | Enum | `'active'` (approved) or `'pending_approval'` |
| `specialty` | String | Required | Area of clinical specialization |
| `qualifications` | String | Required | Academic and clinical certifications |
| `medical_registration_number`| String | Required | Verified medical board license number |
| `experience_years` | Integer | $\ge 0$ | Years of professional practice |
| `rating` | Float | $1.0 - 5.0$ | Aggregate patient satisfaction rating |
| `consultation_fee` | String | Required | Standard consultation fee description |
| `available_days` | Array[String] | Required | Days of the week available for consults |
| `available_slots` | Array[String] | Required | Specific time slots available for booking |

---

#### 3.3 Collection: `appointments`
Tracks patient consultations with assigned dermatologists.

| Field Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | String | PK, Required | Unique appointment code (e.g., `APT-2026-001`) |
| `patient_id` | String | FK -> `users.id` | Booking patient identifier |
| `patient_name` | String | Required | Patient full name |
| `doctor_id` | String | FK -> `doctors.id`| Assigned clinician identifier |
| `doctor_name` | String | Required | Clinician full name |
| `appointment_date` | String | YYYY-MM-DD | Scheduled consultation date |
| `appointment_time_slot` | String | Required | Time slot (e.g., `"10:30 AM"`) |
| `symptoms_description` | String | Required | Patient narrative of lesion onset and sensation |
| `preferred_mode` | String | Enum | `"Tele-Derm Video Consultation"`, `"In-Clinic"` |
| `status` | String | Enum | `'confirmed'`, `'pending'`, `'completed'`, `'cancelled'` |
| `doctor_notes` | String | Nullable | Clinical notes and observations documented by doctor |
| `follow_up_recommended` | String | Nullable | Doctor-prescribed follow-up interval |
| `created_at` | String | Timestamp | Date of appointment creation |
