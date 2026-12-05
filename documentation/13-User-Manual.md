# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 13: User Manual

---

### 1. Patient User Manual

#### 1.1 Creating a Patient Account
1. Open your browser and navigate to `http://localhost:5173/register` (or `http://localhost:80/register` in Docker).
2. Enter your **Full Name**, **Email Address**, and choose a secure **Password** ($\ge 8$ characters).
3. Select your **Date of Birth** from the calendar picker. The system will **automatically calculate and display your age**.
4. Select your **Gender** and enter your **Mobile Contact Number**.
5. *(Optional)* Provide known skin health history, allergies (e.g. Penicillin, Latex), and sun sensitivity.
6. Check the medical screening consent box and click **"Register Patient Account"**.
7. You will be automatically authenticated and directed to your **Patient Dashboard**.

#### 1.2 Uploading a Skin Lesion for AI Screening
1. From the navigation sidebar, click **"AI Skin Analysis"** (`/upload`).
2. Verify that the **Backend API Status** shows **"Connected & Healthy"** (FastAPI @ Port 8000).
3. Specify the target **Body Location** (e.g., "Left shoulder", "Back — upper", "Right forearm").
4. Click the upload zone or drag-and-drop a close-up dermoscopy or high-resolution macroscopic photograph.
   - *Supported Formats*: JPEG, PNG, WEBP, BMP.
   - *Maximum Size*: 10 MB.
5. Click **"Analyze Skin Photo"**.
6. The system displays:
   - **OpenCV Quality Check**: Verification of image sharpness, illumination, and contrast.
   - **Lesion Detection & ABCD Assessment**: Asymmetry score, Border compactness, Color variegation, and Diameter estimation.
   - **AI Prediction & Risk Level**: Condition diagnosis, confidence percentage, and clinical guidance.

#### 1.3 Downloading Your Official Clinical PDF Report
1. Once screening completes, click **"View Clinical Reports"** or navigate to **"Clinical Reports"** (`/reports`).
2. Select your examination from the reports list.
3. Click the **"Download Official PDF Report"** button in the top action bar.
4. Your browser will download `DermAI_Report_{id}.pdf`, an official high-resolution printable report complete with patient demographics, image thumbnail, quality scores, ABCD table, and disclaimer.

#### 1.4 Booking a Tele-Derm Consultation
1. Navigate to **"Doctor Appointments"** (`/appointments`).
2. Review the directory of board-certified dermatologists.
3. Select your preferred practitioner, consultation date, and available time slot.
4. Describe your symptoms (onset duration, itching, bleeding, or color change) and submit.

---

### 2. Doctor User Manual

#### 2.1 Doctor Registration & Administrative Approval
1. Navigate to `http://localhost:5173/register-doctor`.
2. Fill in:
   - Full Legal Name with title (e.g. "Dr. Jonathan Reed, MD").
   - Official Medical Email.
   - Secure Password ($\ge 8$ characters).
   - **Medical Registration / License Number** (e.g. "MED-REG-48921").
   - **Medical Qualifications** (e.g. "MD Dermatology, FAAD").
   - **Specialization Area** (e.g. "Skin Cancer & Surgical Oncology").
   - **Clinical Experience Years**.
   - Contact Mobile Number.
3. Click **"Submit Doctor Registration for Approval"**.
4. The system securely records your application and places your account in **Pending Admin Approval** status.
   - *Note*: Any login attempt before admin verification will be blocked with a clear approval gate message.
5. Once the Medical Administrator verifies your credentials, you can sign in at `/login`.

#### 2.2 Reviewing Consultations & Documenting Notes
1. Sign in with your registered medical email and password.
2. The system automatically routes you to the **Doctor Portal** (`/clinician`).
3. View your **Patient Consultation Queue** and active appointment roster.
4. Click **"Document Consultation Notes"** on any scheduled patient appointment.
5. Enter your clinical observations, examination findings, and select a recommended follow-up interval (e.g. "2 weeks", "3 months", "Annual biopsy monitoring").
6. Click **"Save Clinical Notes & Update Status"**. The patient is automatically notified in real time.

---

### 3. Medical Administrator Manual

#### 3.1 Administrator Login
1. Navigate to `/login`.
2. Enter the provisioned administrator email: `admin@dermai.clinical`.
3. Enter the provisioned initial password: `DermAI@Admin2026!Secure`.
4. Click **"Sign In"**. You are immediately routed to the **Administration Dashboard** (`/admin`).

#### 3.2 Reviewing & Approving Doctor Applications
1. On the Administration Dashboard, select the **"Doctor Approvals"** tab.
2. Review the list of pending medical practitioners:
   - Check the applicant's **Medical Registration Number**, **Qualifications**, **Specialty**, and **Experience**.
3. To grant clinical privileges:
   - Click the green **"Approve Doctor"** button.
   - The doctor's account status immediately transitions to `active`, and they receive an in-app activation notification.
4. To reject an unverified applicant:
   - Click the red **"Reject"** button. The account is flagged as rejected and access is denied.

#### 3.3 Patient & System Oversight
- Access the **Patients** tab to review registered clinical demographics and audit logs.
- Access the **Appointments** tab to monitor clinic-wide tele-derm consultation volume.
- Monitor live server telemetry, database connection health, and HIPAA compliance indicators.
