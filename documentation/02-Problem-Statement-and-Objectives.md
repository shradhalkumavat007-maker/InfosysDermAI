# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 02: Problem Statement and Objectives

---

### 1. Problem Statement

#### 1.1 The Clinical Dilemma
Dermatological disorders affect approximately one-third of the global population. Among them, skin malignancies—including melanoma, basal cell carcinoma (BCC), squamous cell carcinoma (SCC), and dysplastic nevi—demand rapid and precise diagnosis. However, contemporary healthcare systems encounter significant barriers:
- **Severe Shortage of Dermatologists**: In many regions, the ratio of dermatologists to the population is fewer than 3.4 per 100,000 citizens. Patients routinely wait between 30 to 120 days for a specialist consultation.
- **Suboptimal Accuracy in Primary Care**: General practitioners without dermoscopic training achieve diagnostic accuracy of only 60–75% when triaging pigmented lesions, leading to high rates of unnecessary excisional biopsies or, conversely, overlooked malignancies.
- **Low-Quality User Captures**: Public attempts at tele-dermatology frequently fail due to unfocused, poorly lit, or low-resolution smartphone photographs that clinicians cannot interpret.
- **Lack of Objective Lesion Metrics**: Patient descriptions such as "the mole got darker" or "it looks weird" lack the quantitative geometric and colorimetric data required to track evolution over time.
- **Privacy and Role Authentication Deficiencies**: Many existing prototype apps use insecure demo logins, hardcoded credentials, or fail to gate doctor privileges, exposing sensitive patient health information to unauthorized parties.

---

### 2. Project Objectives

The DermAI project is structured around clear, quantifiable engineering and clinical objectives:

#### 2.1 Primary Objectives
1. **Automated Image Quality Assessment**:
   Implement an automated image pre-screening pipeline utilizing OpenCV to evaluate image sharpness (Laplacian variance $> 100$), illumination balance (mean intensity between 60 and 200), and dynamic contrast ($> 20$). Reject or flag substandard images before computational analysis.
2. **Dermatological ABCD Rule Morphological Feature Extraction**:
   Develop computer vision algorithms to calculate the classic clinical ABCD criteria:
   - **Asymmetry ($A$)**: Two-axis reflective overlap discrepancy of the segmented lesion mask.
   - **Border Irregularity ($B$)**: Isoperimetric quotient ($4\pi \times \text{Area} / \text{Perimeter}^2$) capturing notched, jagged, or scalloped borders.
   - **Color Variegation ($C$)**: Standard deviation across Red, Green, and Blue channels within the lesion region of interest.
   - **Diameter ($D$)**: Spatial scale estimation calibrated to standard dermoscopic fields of view.
3. **Rigorous Manual Authentication & Administrative Approval Gating**:
   Replace all demo credentials and role buttons with manual registration:
   - Patient registration requiring Full Name, Email, Password, Date of Birth, automatically calculated Age, Gender, and Mobile Number.
   - Doctor registration requiring Medical Registration Number, Qualifications, Specialization, Experience, and Mobile Number.
   - Mandatory Administrative Approval Gate preventing doctor accounts from accessing patient records until medical credentials are confirmed.
4. **End-to-End Milestone 4 Integration**:
   Connect React frontend components with the FastAPI backend and persistent database store to provide real-time dashboards for Patients, Doctors, and Administrators.
5. **Downloadable Clinical PDF Reports**:
   Generate official, printable, high-resolution PDF summaries incorporating patient demographics, dermoscopy scan thumbnails, OpenCV quality metrics, ABCD breakdown tables, AI predictions, and clinician notes.
6. **Containerized Production Deployment**:
   Package frontend and backend into production-grade multi-stage Docker containers orchestrated via `docker-compose.yml` with persistent storage and health monitoring.

---

### 3. Scope of Work

| Area | In-Scope | Out-of-Scope |
| :--- | :--- | :--- |
| **Image Analysis** | Epiluminescence dermoscopy and high-resolution macroscopic close-ups of pigmented skin lesions. | Whole-body photography, pathology slide gigapixel imaging, or non-cutaneous imaging. |
| **Triage & Decision Support** | Automated ABCD computation, risk level stratification (Low, Moderate, High), and clinical suggestions. | Definitive histopathological biopsy diagnosis or autonomous drug prescription. |
| **User Roles** | Patient (screening, appointments, history), Clinician (review, notes, consultations), Administrator (doctor verification, system oversight). | Direct insurance billing, payment gateway processing, or lab courier integration. |
| **Platforms** | Responsive Web Application supporting Desktop, Tablet, and Mobile browsers. | Native iOS/Android app store binaries. |
