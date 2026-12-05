# DermAI Application Visual Interface & Screenshots Manifest

This directory catalogs the primary user interfaces, clinical portals, and responsive layouts implemented in the DermAI Milestone 4 release.

---

### 1. Documented Interfaces & Views

| Screen / Interface Name | Route | Target User Role | Key Features Displayed |
| :--- | :--- | :--- | :--- |
| **Landing & Clinical Portal** | `/` | Public | Hero introduction, tele-dermatology value proposition, feature breakdown, medical disclaimer. |
| **Sign In Portal** | `/login` | All Roles | Real manual authentication with email and password, forgot password link, no prefilled demo values. |
| **Patient Registration** | `/register` | Patients | Full name, email, password, Date of Birth picker, automatically calculated Age, mobile number, medical history. |
| **Doctor Registration** | `/register-doctor` | Doctors | Medical registration number, qualifications, specialization, experience years, mobile, admin approval notice. |
| **Password Recovery** | `/forgot-password` & `/reset-password` | All Roles | Secure email token delivery, password reset validation. |
| **Patient Dashboard** | `/dashboard` | Patient | Active consultations, dermoscopy scan history, quick upload launcher, risk evolution tracker. |
| **AI Skin Screening Engine** | `/upload` | Patient / Clinician | Live FastAPI health banner, drag-and-drop photo upload, OpenCV quality metrics, ABCD dermoscopy breakdown, risk badge. |
| **Doctor Clinical Portal** | `/clinician` | Doctor | Active patient consultation queue, clinical notes editor, follow-up scheduler, dermoscopy scan reviewer. |
| **Administration Dashboard** | `/admin` | Administrator | System statistics, registered patients roster, active doctor directory, **Doctor Approvals Queue** with approve/reject actions. |
| **Clinical Reports & PDF Export**| `/reports` | Patient / Doctor | Detailed clinical record inspection, printable layout, and direct **"Download Official PDF Report"** button. |
| **Doctor Appointment Booking** | `/appointments` | Patient | Accredited dermatologist catalog, date and time slot selector, symptoms narrative input. |
| **Disease Knowledge Guide** | `/disease-info` | All Roles | Comprehensive catalog of skin diseases, symptoms, risk factors, and non-prescriptive safe precautions. |
