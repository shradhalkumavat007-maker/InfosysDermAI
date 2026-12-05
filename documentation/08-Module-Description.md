# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 08: Module Description

---

### 1. Architectural Modules Overview

DermAI is partitioned into distinct modular subsystems following separation-of-concerns principles:

```
DermAI Modular Architecture
├── 1. Authentication & RBAC Module (backend/app/core/security.py)
├── 2. Image Quality Assurance Engine (backend/app/services/quality_check.py)
├── 3. Preprocessing & Segmentation Engine (backend/app/services/preprocessing.py)
├── 4. Morphological ABCD & AI Classifier (backend/app/services/ai_engine.py)
├── 5. PDF Clinical Report Generator (backend/app/services/pdf_generator.py)
├── 6. Clinical Tele-Health & Appointment Manager (backend/app/services/storage.py)
├── 7. Knowledge Catalog & Care Provider (backend/app/services/disease_info.py)
└── 8. User Interface & Interactive Dashboards (frontend/src/pages/*)
```

---

### 2. Deep-Dive Specification by Module

#### Module 1: Authentication & Role-Based Access Control
- **Primary Source**: `backend/app/core/security.py`
- **Key Responsibilities**:
  - Hashing plain-text passwords using NIST SP 800-132 PBKDF2-SHA256 with 100,000 iterations and 16-byte random salt.
  - Generating HMAC-SHA256 signed access tokens with custom claims (`sub`, `role`, `email`, `exp`).
  - Enforcing authorization guards: `get_current_user` rejects invalid tokens or users with status `pending_approval` / `rejected`.
  - Managing password recovery: token generation (`generate_secure_token()`) and validation with 1-hour expiration.

#### Module 2: Image Quality Assurance Engine
- **Primary Source**: `backend/app/services/quality_check.py`
- **Key Responsibilities**:
  - **Blur Detection**: Calculates the variance of the 2D Laplacian operator across the grayscale image. A score $< 100.0$ triggers a blur rejection alert.
  - **Illumination Assessment**: Evaluates the mean grayscale pixel intensity. Values $< 60$ trigger an "underexposed" flag; values $> 200$ trigger an "overexposed" flag.
  - **Dynamic Contrast Scoring**: Calculates the standard deviation of grayscale intensities. Values $< 20.0$ indicate insufficient tonal separation between the lesion and surrounding skin.

#### Module 3: Preprocessing & Segmentation Engine
- **Primary Source**: `backend/app/services/preprocessing.py`
- **Key Responsibilities**:
  - Applying bilateral filtering ($d=9, \sigma_{\text{color}}=75, \sigma_{\text{space}}=75$) to suppress epidermal hairs and specular reflection while maintaining sharp lesion boundaries.
  - Normalizing color channels to standard sRGB distributions.
  - Resizing tensors to canonical deep learning input dimensions ($224 \times 224$ pixels).

#### Module 4: Morphological ABCD & AI Classifier
- **Primary Source**: `backend/app/services/ai_engine.py`
- **Key Responsibilities**:
  - **Lesion Isolation**: Applies Otsu adaptive inverse binarization and morphological closing with an elliptical structuring element ($7 \times 7$).
  - **Asymmetry ($A$)**: Extracts horizontal and vertical mirror reflections of the segmented crop and calculates normalized pixel difference:
    $$A_{\text{score}} = \frac{1}{2} \left( \frac{\sum |I - I_{\text{flipH}}|}{255 \cdot N} + \frac{\sum |I - I_{\text{flipV}}|}{255 \cdot N} \right)$$
  - **Border Irregularity ($B$)**: Measures isoperimetric compactness:
    $$\text{Compactness} = \frac{4 \pi \times \text{Area}}{\text{Perimeter}^2}, \quad B_{\text{score}} = \max(0, 1 - \text{Compactness})$$
  - **Color Variegation ($C$)**: Computes standard deviation across RGB channels within the masked lesion contour.
  - **Diameter ($D$)**: Scales pixel bounding diameter to physical optical scale ($15\text{ mm}$ dermoscopic reticle).
  - **Risk Stratification**: Employs Total Dermoscopy Score logic to classify the lesion into Low, Moderate, or High risk with detailed clinical rationales.

#### Module 5: PDF Clinical Report Generator
- **Primary Source**: `backend/app/services/pdf_generator.py`
- **Key Responsibilities**:
  - Synthesizing patient demographics, examination details, OpenCV quality metrics, ABCD findings table, and attending clinician notes into a high-resolution A4 canvas.
  - Decoding base64 lesion image previews and embedding them into the report.
  - Generating standard PDF bytes streamed via `GET /api/v1/reports/{report_id}/pdf` with appropriate `Content-Disposition: attachment` headers.

#### Module 6: Tele-Health & Appointment Manager
- **Primary Source**: `backend/app/services/storage.py` & `routes.py`
- **Key Responsibilities**:
  - Managing patient bookings, time slot allocation, and doctor notification dispatches.
  - Facilitating clinical consultation documentation, doctor findings, and automated notification delivery to the patient.
  - Providing the administrative approval queue (`/admin/doctors/{id}/approval`) to activate verified doctor credentials.
