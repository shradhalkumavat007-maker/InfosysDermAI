# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 03: Literature Survey

---

### 1. Evolution of Computer-Aided Dermatology

Computer-aided diagnosis (CAD) in dermatology has evolved through three distinct technological eras:

```
┌─────────────────────────┐     ┌─────────────────────────┐     ┌─────────────────────────┐
│     Era 1 (1990-2010)   │     │     Era 2 (2012-2017)   │     │     Era 3 (2018-2026)   │
│  Handcrafted Feature CV │ ──> │ Deep CNN Classification │ ──> │ Multi-Modal Hybrid CAD  │
│  Border tracing, GLCM,  │     │ ResNet, VGG, Inception, │     │ Quality checks + ABCD   │
│  Otsu thresholding, TDS │     │ ISIC benchmark datasets │     │ + DL + Tele-Health RBAC │
└─────────────────────────┘     └─────────────────────────┘     └─────────────────────────┘
```

#### 1.1 The Clinical ABCD Rule (Stolz et al., 1994)
The ABCD rule of dermoscopy was formulated by Wilhelm Stolz and colleagues to enable reproducible visual triage of pigmented skin lesions without invasive surgery:
$$\text{Total Dermoscopy Score (TDS)} = (A \times 1.3) + (B \times 0.1) + (C \times 0.5) + (D \times 0.5)$$
Where:
- $A$ (Asymmetry, 0 to 2): Assessed along perpendicular principal axes.
- $B$ (Border, 0 to 8): Evaluates abrupt transition versus gradual fade-out in 8 pie-wedge segments.
- $C$ (Color, 1 to 6): Presence of white, red, light brown, dark brown, blue-gray, and black chromophores.
- $D$ (Diameter, 1 to 5): Physical lesion size under calibrated reticle ($> 6\text{ mm}$ indicates higher risk).

A TDS below 4.75 indicates a benign lesion; between 4.75 and 5.45 suggests a suspicious dysplastic lesion requiring follow-up; and above 5.45 indicates high probability of malignant melanoma.

#### 1.2 Deep Learning Breakthroughs (Esteva et al., Nature 2017)
In 2017, Andre Esteva et al. published landmark research demonstrating that a deep Convolutional Neural Network (Inception-v3) trained on a dataset of 129,450 clinical and dermoscopic images achieved dermatologist-level classification sensitivity (95.0%) and specificity (75.8%) across 2,032 skin diseases. This established the viability of algorithmic triage.

#### 1.3 Preprocessing and Quality Assessment Literature
Subsequent clinical trials revealed that deep neural networks deployed in real-world scenarios suffer dramatic performance degradation when presented with out-of-focus, under-illuminated, or artifact-heavy images (Codella et al., 2019). Research by Celebi et al. (2015) demonstrated that:
1. Laplacian variance thresholding ($> 100$) effectively catches out-of-focus mobile captures.
2. Bilateral filtering reduces fine epidermal hair artifacts and specular reflectance while preserving critical marginal contours.
3. Color constancy adjustments (Gray World / Shades of Gray algorithms) attenuate lighting variance across diverse mobile sensor hardware.

---

### 2. Comparative Analysis of Existing Systems

| Platform / Approach | Image Quality Control | Morphological Feature Transparency | Real Authentication & RBAC | Doctor Approval Workflow | Automated PDF Export |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Traditional ISIC Web Tools** | ❌ None | ❌ Black-box only | ❌ None / Open | ❌ No | ❌ Raw JSON only |
| **Commercial Consumer Apps (SkinVision, etc.)** | ⚠️ Proprietary | ❌ Black-box only | ⚠️ Cloud Auth | ❌ Proprietary network | ⚠️ Paid add-on |
| **Open-Source Research Repos** | ❌ None | ⚠️ Manual scripts | ❌ Demo hardcoded | ❌ None | ❌ None |
| **DermAI Platform (This Work)** | **✓ OpenCV Laplacian + Brightness + Contrast** | **✓ Explicit ABCD parameter breakdown** | **✓ Salted PBKDF2-SHA256 + HMAC Token** | **✓ Dedicated Admin Approval Gate** | **✓ Pixel-perfect Clinical PDF Generation** |

---

### 3. Synthesis and Research Gap

Existing open-source and commercial solutions generally present a sharp dichotomy:
1. They either present deep learning models as impenetrable "black boxes" with no feature transparency, alienating clinicians who require explainable morphological reasoning.
2. Or they operate as disconnected machine learning scripts without patient history, authenticated doctor-patient tele-dermatology appointments, or downloadable clinical documentation.

**DermAI** fills this specific void by unifying transparent OpenCV morphological feature extraction with deep learning inference, robust RBAC authentication, doctor verification gating, and comprehensive clinical documentation.
