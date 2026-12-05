# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 06: DFD and UML Diagrams

---

### 1. Data Flow Diagrams (DFD)

#### 1.1 Context-Level DFD (Level 0)

```mermaid
flowchart TD
    P["Patient"]
    D["Doctor / Clinician"]
    A["Medical Administrator"]

    SYS(["DermAI Tele-Dermatology Platform"])

    P -- "Registration details, Skin photos, Appointment requests" --> SYS
    SYS -- "Screening results, ABCD metrics, Clinical PDF reports" --> P

    D -- "Registration with Medical Reg #, Consultation notes" --> SYS
    SYS -- "Assigned appointments, Patient dermoscopy scans" --> D

    A -- "Doctor verification, Privilege grants/rejections" --> SYS
    SYS -- "Audit logs, System stats, Pending applications" --> A
```

---

#### 1.2 DFD Level 1: Subsystem Interaction

```mermaid
flowchart TD
    P["Patient / Doctor / Admin"]

    P1["1.0 Authentication & RBAC Gate"]
    P2["2.0 Quality Pre-Check Pipeline"]
    P3["3.0 Lesion Segmentation & ABCD CV"]
    P4["4.0 Clinical Report & PDF Generator"]
    P5["5.0 Tele-Derm Appointments & Notes"]

    DB1[("Users & Credentials")]
    DB2[("Analyses & Scans")]
    DB3[("Appointments & Consultations")]
    DB4[("Reports Catalog")]

    P -- "Email, Password, Registration" --> P1
    P1 -- "Hashed Credentials" --> DB1
    P1 -- "Verify Auth & Roles" --> P

    P -- "Skin Lesion Photo" --> P2
    P2 -- "Quality Validated Frame" --> P3
    P3 -- "ABCD Metrics & Diagnostic Score" --> DB2

    DB2 -- "Metrics & Preview" --> P4
    P4 -- "Generated PDF Report" --> DB4
    P4 -- "Downloadable PDF File" --> P

    P -- "Book Appointment" --> P5
    P5 -- "Store Schedule" --> DB3
    P5 -- "Clinical Consultation Notes" --> DB3
```

---

### 2. UML Diagrams

#### 2.1 Use Case Diagram

```mermaid
flowchart LR
    subgraph Users
        Patient((Patient))
        Doctor((Doctor))
        Admin((Administrator))
    end

    subgraph DermAI System
        UC1[Register Patient Account]
        UC2[Apply for Doctor Credentials]
        UC3[Sign In with Email & Password]
        UC4[Upload Lesion Photo]
        UC5[View Quality & ABCD Analysis]
        UC6[Download Official Clinical PDF]
        UC7[Book Doctor Consultation]
        UC8[Document Consultation Notes]
        UC9[Approve / Reject Doctor Applications]
        UC10[Monitor Telemetry & Audit Records]
    end

    Patient --> UC1
    Patient --> UC3
    Patient --> UC4
    Patient --> UC5
    Patient --> UC6
    Patient --> UC7

    Doctor --> UC2
    Doctor --> UC3
    Doctor --> UC5
    Doctor --> UC6
    Doctor --> UC8

    Admin --> UC3
    Admin --> UC9
    Admin --> UC10
```

---

#### 2.2 Sequence Diagram: Image Screening, ABCD Extraction & PDF Download

```mermaid
sequenceDiagram
    autonumber
    actor Patient
    participant UI as React Frontend
    participant API as FastAPI Backend
    participant QC as Quality Checker (OpenCV)
    participant AI as AI Engine (ABCD CV)
    participant PDF as PDF Generator
    participant DB as Persistent Store

    Patient->>UI: Selects skin lesion photo & clicks "Analyze Skin Photo"
    UI->>API: POST /api/v1/images/predict (Multipart Form)
    API->>QC: assess_image_quality(image_bgr)
    QC-->>API: QualityMetrics (Blur: 142.5, Lighting: PASS, Contrast: PASS)
    API->>AI: predict_skin_condition(image_bgr)
    AI->>AI: Compute Otsu threshold & Bilateral filter
    AI->>AI: Compute Asymmetry, Border, Color, Diameter
    AI-->>API: PredictionResult (Melanocytic Nevus, 92%, ABCD Breakdown)
    API->>DB: save_analysis(record) & save_report(report)
    DB-->>API: Analysis ID & Report ID generated
    API-->>UI: DiseasePredictionResponse JSON
    UI-->>Patient: Displays preview, ABCD cards, and risk badge

    Patient->>UI: Clicks "Download Official PDF Report"
    UI->>API: GET /api/v1/reports/{report_id}/pdf
    API->>DB: get_report_by_id(report_id)
    DB-->>API: Report & Analysis metadata
    API->>PDF: generate_clinical_report_pdf(report, analysis)
    PDF-->>API: Standardized A4 PDF Bytes (Magic: %PDF)
    API-->>UI: 200 OK (Content-Type: application/pdf)
    UI-->>Patient: Browser triggers DermAI_Report_{report_id}.pdf download
```

---

#### 2.3 State Diagram: Doctor Account Verification Lifecycle

```mermaid
stateDiagram-v2
    [*] --> FormSubmitted: Doctor submits registration form with Med Reg #
    FormSubmitted --> PendingApproval: Stored in DB with status = pending_approval

    state PendingApproval {
        [*] --> GatedAccess: Login attempts blocked with HTTP 403
        GatedAccess --> QueuedInAdmin: Visible in Admin "Doctor Approvals" tab
    }

    PendingApproval --> Active: Admin clicks "Approve Doctor"
    PendingApproval --> Rejected: Admin clicks "Reject Doctor"

    state Active {
        [*] --> FullPortalAccess
        FullPortalAccess --> ReviewPatientScans
        FullPortalAccess --> DocumentConsultationNotes
        FullPortalAccess --> UpdateFollowUp
    }

    state Rejected {
        [*] --> AccessDenied: Login forbidden with rejection notice
    }
```
