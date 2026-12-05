# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 09: Implementation Details

---

### 1. Technology Implementation Matrix

| Tier / Subsystem | Primary Technologies | Key Libraries / Packages | Architecture Role |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React 18.3, TypeScript 5.5 | `react-router-dom` v7, `lucide-react` | Component hierarchy, state binding, routing |
| **Frontend Styling** | Tailwind CSS 3.4, PostCSS | `@tailwindcss/typography`, Autoprefixer | Responsive utility-first clinical design |
| **Backend Framework** | FastAPI 0.115, Starlette | `uvicorn[standard]` 0.30+, `pydantic` 2.8+ | RESTful ASGI API routing, async request pipeline |
| **Computer Vision** | OpenCV Headless 4.10+ | `numpy` 1.26+, `pillow` 10.4+ | Laplacian kernels, Otsu segmentation, ABCD metrics |
| **PDF Generation** | Pillow Image Canvas | `PIL.Image`, `PIL.ImageDraw`, `PIL.ImageFont` | Vector layout, font rendering, PDF byte streaming |
| **Security & Auth** | Python Standard Cryptography | `hashlib`, `hmac`, `secrets`, `base64` | PBKDF2-SHA256, HMAC-SHA256 tokens, timing defense |
| **Containerization** | Docker Engine, Compose | Multi-Stage Node + Python Slim Images | Container orchestration and volume bindings |

---

### 2. Implementation of Real Authentication & RBAC

#### 2.1 Password Hashing Implementation
To prevent dependency conflicts and ensure 100% platform portability across Windows, Linux, and macOS containers, DermAI utilizes Python's native `hashlib.pbkdf2_hmac` implementing NIST SP 800-132:
```python
def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000)
    return f"pbkdf2_sha256$100000${salt}${key.hex()}"
```
Verification executes in constant time using `hmac.compare_digest` to eliminate timing attack vectors:
```python
def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        parts = hashed_password.split("$")
        rounds, salt, expected_hex = int(parts[1]), parts[2], parts[3]
        computed = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), salt.encode("utf-8"), rounds)
        return hmac.compare_digest(computed.hex(), expected_hex)
    except Exception:
        return False
```

#### 2.2 Doctor Approval Gating Logic
When a medical practitioner submits a doctor application, the account is created with `status: "pending_approval"`. The login endpoint intercepts and blocks unapproved doctors:
```python
if user.get("role") == "clinician" and user.get("status") == "pending_approval":
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Your doctor account is currently pending Medical Administrator approval."
    )
```
Administrators review pending doctors in the `AdminDashboard` and trigger `/admin/doctors/{id}/approval`, transitioning `status` to `"active"` and dispatching an in-app activation notification.

---

### 3. Computer Vision & Preprocessing Implementation

#### 3.1 Blur Detection via Laplacian Variance
```python
def assess_image_quality(image_bgr: np.ndarray) -> QualityMetrics:
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    is_blurry = laplacian_var < 100.0
    ...
```

#### 3.2 Otsu Segmentation & Lesion Contour Extraction
```python
blurred = cv2.bilateralFilter(gray, d=9, sigmaColor=75, sigmaSpace=75)
_, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
closed = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel, iterations=2)
contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
largest_contour = max(contours, key=cv2.contourArea)
```

#### 3.3 Two-Axis Asymmetry Calculation
```python
x, y, w, h = cv2.boundingRect(largest_contour)
crop = closed[y:y+h, x:x+w]
flipped_h = cv2.flip(crop, 1)
diff_h = np.sum(np.abs(crop.astype(np.float32) - flipped_h.astype(np.float32))) / (255.0 * crop.size)
flipped_v = cv2.flip(crop, 0)
diff_v = np.sum(np.abs(crop.astype(np.float32) - flipped_v.astype(np.float32))) / (255.0 * crop.size)
asymmetry_score = float(round((diff_h + diff_v) / 2.0, 3))
```
