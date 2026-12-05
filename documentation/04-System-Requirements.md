# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 04: System Requirements Specification (SRS)

---

### 1. Functional Requirements (FR)

#### 1.1 Authentication & User Management
- **FR-1.1**: The system shall support manual patient registration capturing Full Name, Email Address, Password, Confirm Password, Date of Birth (YYYY-MM-DD), automatically calculated Age, Biological Gender, and Mobile Number.
- **FR-1.2**: The system shall support doctor registration capturing Full Name, Medical Email, Password, Confirm Password, Medical Registration Number, Qualifications, Specialization Area, Clinical Experience Years, and Mobile Number.
- **FR-1.3**: The system shall enforce an Administrative Approval Gate. Newly registered doctor accounts must be initialized with status `pending_approval`. Doctors shall be forbidden from logging into clinical portals until approved by an administrator.
- **FR-1.4**: The system shall support secure password hashing using salted PBKDF2-SHA256 with 100,000 iterations. Plain-text passwords shall never be persisted or logged.
- **FR-1.5**: The system shall generate cryptographically signed HMAC-SHA256 session tokens with expiration timestamps.
- **FR-1.6**: The system shall provide password recovery via `forgot-password` and `reset-password` endpoints utilizing one-time expiring verification tokens.
- **FR-1.7**: The system shall prevent public registration of administrator accounts. Administrative accounts shall only be provisioned through secure configuration.

#### 1.2 Image Quality Assessment & Preprocessing
- **FR-2.1**: The system shall accept images in JPEG, PNG, WEBP, and BMP formats with a maximum file size of 10 MB.
- **FR-2.2**: The system shall compute the Laplacian variance of the uploaded image to assess blur:
  $$\sigma^2 = \frac{1}{WH} \sum_{x,y} \left( \nabla^2 I(x,y) - \mu \right)^2$$
- **FR-2.3**: The system shall evaluate mean illumination intensity and dynamic contrast (standard deviation). Images with extreme underexposure or contrast deficits shall trigger clinical warning notices.
- **FR-2.4**: The system shall perform edge-preserving bilateral filtering and normalize dimensions to $224 \times 224$ pixels.

#### 1.3 Lesion Detection & ABCD Morphological Analysis
- **FR-3.1**: The system shall perform Otsu adaptive inverse segmentation and morphological closing to isolate the pigmented lesion mask.
- **FR-3.2**: The system shall calculate horizontal and vertical reflective symmetry discrepancy to quantify Asymmetry ($A$).
- **FR-3.3**: The system shall calculate the isoperimetric quotient ($4\pi \times \text{Area} / \text{Perimeter}^2$) to quantify Border Irregularity ($B$).
- **FR-3.4**: The system shall calculate cross-channel standard deviation within the lesion region of interest to quantify Color Variegation ($C$).
- **FR-3.5**: The system shall estimate physical optical dimension ($D$) based on optical dermoscopy spatial scaling.

#### 1.4 Clinical Consultations & Tele-Dermatology
- **FR-4.1**: Patients shall be able to browse accredited dermatologists and book appointments specifying preferred date, time slot, symptoms, and consultation modality.
- **FR-4.2**: Attending dermatologists shall be able to document consultation notes, prescribe safe topical care precautions, and schedule follow-up intervals.
- **FR-4.3**: The system shall generate downloadable, high-resolution clinical PDF reports containing complete patient demographics, image thumbnails, quality scores, ABCD tables, AI risk ratings, and clinician signatures.

---

### 2. Non-Functional Requirements (NFR)

| Identifier | Category | Requirement Specification |
| :--- | :--- | :--- |
| **NFR-1** | **Performance** | Image quality check and ABCD feature extraction response time shall be $< 1.5$ seconds for images up to 10 MB. |
| **NFR-2** | **Availability** | The system container architecture shall achieve $\ge 99.5\%$ operational uptime. |
| **NFR-3** | **Security** | All passwords shall be hashed using NIST SP 800-132 PBKDF2-SHA256 (100,000 iterations). Tokens shall be signed with HMAC-SHA256. |
| **NFR-4** | **Data Integrity** | Patient health records, appointment updates, and analysis logs shall be stored atomically using thread-safe write locks. |
| **NFR-5** | **Scalability** | The decoupled API design shall support horizontal container scaling behind an Nginx reverse proxy load balancer. |
| **NFR-6** | **Compatibility** | The user interface shall be fully responsive across mobile screens ($\ge 375\text{px}$), tablets, and high-DPI desktop displays ($\ge 1920\text{px}$). |

---

### 3. Hardware and Software Specifications

#### 3.1 Development & Server Environment
- **Operating System**: Windows 10/11, Ubuntu 22.04 LTS, or macOS 14+
- **Processor**: Intel Core i5/i7 (8th Gen+) or AMD Ryzen 5/7 (4+ physical cores)
- **RAM**: Minimum 8 GB (16 GB recommended for concurrent deep learning tasks)
- **Storage**: Minimum 10 GB available SSD space
- **Runtime Engines**: Python 3.12+, Node.js 20+, Docker Engine 24+

#### 3.2 Client Browser Compatibility
- Google Chrome (v110+)
- Mozilla Firefox (v112+)
- Apple Safari (v16.4+)
- Microsoft Edge (v110+)
