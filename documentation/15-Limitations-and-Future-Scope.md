# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 15: Limitations and Future Scope

---

### 1. Current Limitations

While DermAI incorporates state-of-the-art computer vision, morphological feature extraction, and role-based tele-health workflows, transparent clinical practice necessitates documenting known technical and biological boundaries:

#### 1.1 Optical and Modality Limitations
1. **Dermatoscope Calibration**: Dermoscopic scale calculations assume standardized optical fields of view ($\approx 15\text{ mm}$). Consumer smartphone photographs taken without calibrated dermatoscope lens attachments may exhibit variable optical magnification, impacting absolute physical diameter ($D$) measurements.
2. **Hair and Follicular Occlusion**: Although bilateral filtering suppresses fine vellus hairs, dense scalp or terminal body hair can partially occlude underlying lesion contours, requiring manual razor preparation prior to imaging.
3. **Non-Cutaneous Lesions**: The platform is calibrated specifically for primary cutaneous pigmented lesions and is not intended for mucosal, subungual, or ocular pigmented lesions.

#### 1.2 Algorithmic Limitations
1. **Rare Dermatological Subtypes**: Deep learning models trained predominantly on common cutaneous diseases (melanoma, nevi, BCC, BKL) exhibit lower sensitivity on extremely rare neoplasms (e.g., Merkel cell carcinoma, dermatofibrosarcoma protuberans, atypical fibroxanthoma).
2. **Lack of Histopathological Ground Truth for Non-Biopsied Cases**: Tele-dermatology consultations rely on visual examination. Complete diagnostic certainty remains restricted to formal tissue biopsy and immunohistochemical staining.

#### 1.3 Regulatory and Legal Status
DermAI is engineered as a **Clinical Decision Support System (CDSS)** and screening triage aid. It is **NOT** an FDA-cleared autonomous medical diagnostic device and does not replace the statutory authority of licensed physicians.

---

### 2. Future Scope and Roadmap

```
Future Development Trajectory
├── Q1-Q2 2027: Multi-Modal Patient Evolution Tracking
├── Q3-Q4 2027: Mobile Dermatoscope Hardware Integration
├── Q1-Q2 2028: Federated Clinical Learning & ISIC Multi-Center Consortium
└── Q3-Q4 2028: FDA SaMD (Software as a Medical Device) Clinical Trials
```

#### 2.1 Multi-Modal Lesion Evolution Tracking (Delta-ABCD)
Implement automated chronological lesion registration matching past patient dermoscopy scans with newly captured photos. The algorithm will compute dynamic $\Delta$-ABCD scores to alert clinicians to subtle boundary expansions, pigment darkening, or symmetry shifts occurring over 3, 6, and 12-month intervals.

#### 2.2 Native Mobile Dermatoscope Bluetooth Integration
Integrate Web Bluetooth APIs allowing direct pairing with certified handheld dermatoscope hardware (e.g., DermLite, Heine). This will automate optical magnification calibration, polarized cross-polarized switching, and calibrated scale factor injection.

#### 2.3 Federated Multi-Center Learning
Deploy privacy-preserving Federated Learning across partner hospital networks. This will allow the neural network classification models to continuously learn from diverse patient populations and rare lesion cohorts without patient health records ever leaving the local hospital firewall.

#### 2.4 Generative Visual Heatmaps & Grad-CAM Explainability
Integrate Gradient-weighted Class Activation Mapping (Grad-CAM) directly into the generated PDF reports and web UI, visually overlaying activation heatmaps over the dermoscopy image to show patients and dermatologists exactly which pixels influenced the deep learning classification score.
