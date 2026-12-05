# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 01: Project Overview and Abstract

---

### Executive Summary

**DermAI** is an artificial intelligence-driven clinical decision support and tele-dermatology platform designed to facilitate early triage, objective morphological analysis, and clinical collaboration for dermatological conditions. Skin diseases represent one of the top four leading causes of global non-fatal disease burden, with malignant melanoma and aggressive non-melanoma skin carcinomas presenting life-threatening risks when diagnosis is delayed.

The DermAI ecosystem bridges the critical gap between patients and board-certified dermatologists by integrating:
1. **Real-time Mobile and Desktop Lesion Screening**: Multi-factor image quality verification (Laplacian focus variance, dynamic illumination check, contrast scoring) ensuring that images meet strict clinical diagnostic thresholds before algorithmic processing.
2. **OpenCV Morphological Assessment & ABCD Rule Analysis**: Objective computation of Asymmetry ($A$), Border Irregularity ($B$), Color Variegation ($C$), and Optical Diameter ($D$) yielding standardized Total Dermoscopy Scores (TDS).
3. **Deep Learning Classification & Risk Stratification**: Neural network inference stratifying lesions into benign, dysplastic, and high-risk categories with associated confidence scores.
4. **Role-Based Access Control (RBAC) & Real Authentication**: Salted cryptographic password hashing (PBKDF2-SHA256 with 100,000 iterations), HMAC-SHA256 token authorization, and a mandatory administrative verification gate for doctor credential approval before clinical patient data access.
5. **Tele-Health Collaboration**: Patient appointment booking, interactive consultation notes documentation, follow-up interval scheduling, and automatic generation of downloadable clinical examination PDF reports.

---

### Abstract

Skin cancer incidence has escalated steadily worldwide, with over 300,000 new melanoma cases and millions of keratinocyte cancers diagnosed annually. Early detection remains the most decisive prognostic factor: localized stage I melanoma exhibits a 5-year survival rate exceeding 99%, whereas distant metastatic melanoma survival falls below 35%. However, diagnostic backlogs, scarcity of dermatologists in rural and underserved areas, and high false-negative rates in self-examination contribute to delayed clinical interventions.

This project implements **DermAI**, an end-to-end full-stack tele-dermatology platform engineered using **React, TypeScript, Tailwind CSS, FastAPI, OpenCV, and Python**. The system incorporates an automated five-stage computer vision and deep learning workflow:
1. **Ingestion & Validation**: File format validation, size boundary enforcement, and EXIF/metadata normalization.
2. **Quality Assessment**: Rejection of blurred, severely underexposed, or low-contrast captures using OpenCV Laplacian kernels and histogram analysis.
3. **Bilateral Noise Filtering & Lesion Segmentation**: Edge-preserving denoising followed by Otsu adaptive inverse thresholding and morphological closing to isolate the pigmented lesion mask.
4. **ABCD Dermatological Parameter Extraction**: Quantifying reflective geometric asymmetry, isoperimetric contour compactness for border irregularity, standard deviation across RGB channels for color variegation, and optical spatial diameter estimation.
5. **Clinical Reporting & Doctor Review**: Packaging findings into HIPAA-conscious clinical records, rendering instant pixel-perfect PDF diagnostic summaries, and queuing tele-derm video or in-clinic consultations.

Crucially, DermAI implements strict manual authentication and administrative credential verification for medical practitioners, ensuring that unaccredited users cannot access patient health records. The system is containerized via Docker and Docker Compose with persistent volume bindings for medical data integrity.

---

### Key Project Identifiers

| Metric / Dimension | Value / Specification |
| :--- | :--- |
| **Project Name** | DermAI (Dermatological Artificial Intelligence) |
| **System Version** | Milestone 4 Final Release (v1.0.0) |
| **Architecture** | Client-Server Decoupled Micro-Architecture (SPA + RESTful ASGI) |
| **Frontend Stack** | React 18, TypeScript 5, Vite 7, Tailwind CSS 3, Lucide Icons |
| **Backend Stack** | FastAPI 0.115+, Uvicorn 0.30+, OpenCV Headless, Pillow, NumPy |
| **Security Architecture** | PBKDF2-SHA256 (100,000 iterations), HMAC-SHA256 Bearer Token, RBAC |
| **Containerization** | Docker Engine, Multi-Stage Builds, Docker Compose, Nginx Reverse Proxy |
| **Persistent Storage** | Thread-Safe Atomic JSON Store with Cryptographic Hashes & Base64 Vault |
| **Target Users** | Patients, Accredited Dermatologists/Clinicians, Medical Administrators |
