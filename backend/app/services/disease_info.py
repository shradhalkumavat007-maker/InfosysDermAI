from typing import List, Dict, Any, Optional

DISEASE_CATALOG: List[Dict[str, Any]] = [
    {
        "id": "melanocytic-nevus",
        "name": "Melanocytic Nevus (Normal Mole)",
        "category": "Benign",
        "risk_level": "Low",
        "overview": "A common, harmless skin growth composed of clusters of pigment-producing cells (melanocytes). Most adults have between 10 to 40 moles, which typically remain stable in shape and color over time.",
        "symptoms": [
            "Evenly pigmented brown, tan, or flesh-colored macule or papule",
            "Smooth, regular, symmetric borders",
            "Consistent diameter (typically under 6mm / pencil eraser size)",
            "Absence of spontaneous bleeding, ulceration, or rapid growth"
        ],
        "risk_factors": [
            "Fair skin (Fitzpatrick types I & II)",
            "Extensive lifetime ultraviolet (UV) solar exposure",
            "Genetic predisposition or family history of numerous nevi"
        ],
        "safe_precautions": [
            "Apply broad-spectrum sunscreen (SPF 50+) 15 minutes before sun exposure.",
            "Reapply sunscreen every 2 hours, or immediately after swimming or heavy sweating.",
            "Wear UV-protective wide-brimmed hats and clothing during peak hours (10 AM to 4 PM).",
            "Conduct monthly self-examinations following the ABCDE criteria.",
            "Avoid intentional tanning beds and sunlamps completely."
        ],
        "when_to_see_doctor": [
            "Asymmetry: One half does not match the other half.",
            "Border: Edges become notched, ragged, blurred, or poorly defined.",
            "Color: Color is not uniform (shades of black, brown, red, white, or blue).",
            "Diameter: Growth exceeds 6mm or increases rapidly.",
            "Evolving: Changes in size, shape, surface elevation, itching, or bleeding."
        ],
        "medical_disclaimer": "This information is educational and does not constitute medical advice or a clinical diagnosis. Always consult a board-certified dermatologist for suspicious skin lesions."
    },
    {
        "id": "melanoma",
        "name": "Melanoma (Malignant Lesion Risk)",
        "category": "Malignant",
        "risk_level": "High",
        "overview": "Melanoma is the most serious form of skin cancer, arising from uncontrolled proliferation of melanocytes. When identified and excised early, 5-year survival rates exceed 99%, making prompt clinical evaluation critical.",
        "symptoms": [
            "Asymmetric pigmented lesion with irregular, scalloped borders",
            "Variegated color mixture (shades of dark brown, jet black, pink, or gray)",
            "Lesion that looks substantially different from all other moles ('ugly duckling' sign)",
            "Persistent itching, tenderness, bleeding, crusting, or new nodular elevation"
        ],
        "risk_factors": [
            "Severe blistering sunburns during childhood or adolescence",
            "High lifetime cumulative UV radiation exposure",
            "Personal or family history of melanoma or dysplastic nevus syndrome",
            "Immunosuppression or having more than 50 common moles"
        ],
        "safe_precautions": [
            "Seek immediate evaluation by a certified dermatologist or skin oncologist.",
            "Protect the lesion from trauma, rubbing, or scratch irritation.",
            "Keep the area clean, dry, and protected from direct sunlight.",
            "Never attempt home remedies, cauterization, cutting, or abrasive scrubs.",
            "Document lesion visual appearance with regular high-resolution photographs to show your doctor."
        ],
        "when_to_see_doctor": [
            "Immediate dermatological referral is required for any lesion exhibiting ABCDE features.",
            "Rapid change in elevation, firm texture, or bleeding without physical trauma.",
            "New dark streak under a fingernail or toenail without trauma history."
        ],
        "medical_disclaimer": "Immediate specialist medical evaluation is essential. DermAI is an investigational screening aid and cannot replace a tissue biopsy."
    },
    {
        "id": "basal-cell-carcinoma",
        "name": "Basal Cell Carcinoma (BCC)",
        "category": "Malignant / Locally Invasive",
        "risk_level": "Moderate to High",
        "overview": "The most common form of skin cancer worldwide, arising from basal cells in the epidermis. BCC grows slowly and rarely metastasizes to distant organs, but can cause extensive local tissue destruction if untreated.",
        "symptoms": [
            "Pearly, translucent, shiny pink or white bump with visible tiny blood vessels (telangiectasias)",
            "Non-healing sore that bleeds, oozes, crusts, and remains open for weeks",
            "Raised rolled border with a central indentation or crusted crater",
            "Scar-like area with white, yellow, or waxy appearance and indistinct borders"
        ],
        "risk_factors": [
            "Chronic lifetime sun exposure (face, ears, neck, scalp, shoulders)",
            "Fair skin, blue or green eyes, blonde or red hair",
            "History of radiation therapy, arsenic exposure, or immune suppression"
        ],
        "safe_precautions": [
            "Consult a dermatologist for surgical evaluation (e.g., Mohs micrographic surgery or excision).",
            "Wear high UPF-rated protective hats covering face, ears, and neck.",
            "Use daily broad-spectrum mineral sunscreen (zinc oxide or titanium dioxide).",
            "Avoid picking, squeezing, or rubbing the fragile crusted surface."
        ],
        "when_to_see_doctor": [
            "Any sore that fails to heal within 3 to 4 weeks.",
            "A persistent shiny bump or ulcerated nodule on sun-exposed skin."
        ],
        "medical_disclaimer": "Medical intervention is required to avoid tissue infiltration. Consult a qualified physician for evaluation."
    },
    {
        "id": "squamous-cell-carcinoma",
        "name": "Squamous Cell Carcinoma (SCC)",
        "category": "Malignant",
        "risk_level": "High",
        "overview": "The second most common skin cancer, developing from squamous keratinocytes. While usually treatable when caught early, SCC has a higher potential for metastasis than basal cell carcinoma if left neglected.",
        "symptoms": [
            "Persistent, thick, rough, scaly red patch with irregular borders",
            "Elevated growth with a central depression or rapid horn-like projection (cutaneous horn)",
            "Open sore that crusts, bleeds easily, and persists for weeks",
            "Wart-like firm nodule that grows over months"
        ],
        "risk_factors": [
            "Cumulative chronic lifetime sunlight and UV radiation exposure",
            "Precursor lesions such as untreated Actinic Keratoses",
            "Organ transplant recipients and immunosuppressed individuals",
            "History of human papillomavirus (HPV) infection or chronic burn scars"
        ],
        "safe_precautions": [
            "Schedule an urgent dermatological appointment for histological assessment.",
            "Protect the affected skin from sunlight and mechanical friction.",
            "Apply a clean, non-adhesive protective dressing if lesion catches on clothing.",
            "Strictly avoid caustic over-the-counter wart removers or acids on suspicious lesions."
        ],
        "when_to_see_doctor": [
            "Any rapidly growing firm red bump, horn, or non-healing ulcer.",
            "Tender, scaly plaques on sun-exposed scalp, ears, lips, or hands."
        ],
        "medical_disclaimer": "Early surgical or dermatological excision is standard of care. Seek qualified medical advice promptly."
    },
    {
        "id": "actinic-keratosis",
        "name": "Actinic Keratosis (Solar Keratosis)",
        "category": "Pre-cancerous",
        "risk_level": "Moderate",
        "overview": "A rough, scaly, or crusty patch caused by cumulative damage from ultraviolet light exposure. Considered a pre-cancerous lesion because up to 10% can progress to invasive squamous cell carcinoma if untreated.",
        "symptoms": [
            "Rough, sandpaper-like texture that is often felt before it is clearly seen",
            "Dry, scaly patch ranging from pink, red, tan, or flesh-toned",
            "Mild stinging, tenderness, or burning sensation upon touch or sun exposure",
            "Commonly located on face, bald scalp, forearms, backs of hands, and ears"
        ],
        "risk_factors": [
            "Older adults with years of outdoor work or recreation",
            "Fair skin, freckling tendency, and light hair",
            "History of repeated sunburns and weak immune defense"
        ],
        "safe_precautions": [
            "Apply broad-spectrum mineral sunscreen every morning regardless of weather.",
            "Wear wide-brimmed protective headwear outdoors.",
            "Use gentle, non-irritating, fragrance-free facial moisturizers.",
            "Consult a dermatologist for safe clinical treatments (such as liquid nitrogen cryotherapy or photodynamic therapy).",
            "Do not attempt to scratch off or scrub the scales, which causes micro-tears and infection."
        ],
        "when_to_see_doctor": [
            "Lesion becomes markedly thick, indurated, tender, or begins bleeding.",
            "Multiple new rough lesions developing rapidly on sun-exposed zones."
        ],
        "medical_disclaimer": "Professional clinical monitoring is recommended to ensure pre-cancerous lesions do not progress to invasive cancer."
    },
    {
        "id": "seborrheic-keratosis",
        "name": "Seborrheic Keratosis",
        "category": "Benign",
        "risk_level": "Low",
        "overview": "One of the most common non-cancerous skin growths in older adults. Often described as having a 'stuck-on', waxy, or wart-like appearance. Completely benign with zero potential for malignancy.",
        "symptoms": [
            "Well-circumscribed waxy, stuck-on appearance (looks glued to the skin surface)",
            "Color varies from pale tan to deep dark brown or black",
            "Flat or slightly raised with a velvety or finely verrucous surface",
            "Common on chest, back, neck, and face; harmless but may itch or catch on clothing"
        ],
        "risk_factors": [
            "Advancing age (typically appearing after age 40)",
            "Family history and genetic tendency",
            "Sun exposure may influence quantity on exposed surfaces"
        ],
        "safe_precautions": [
            "No medical treatment is medically required as the condition is benign.",
            "Moisturize skin with gentle ceramides if dryness triggers itching.",
            "Avoid scratching or picking at the lesions to prevent irritation or secondary bacterial infection.",
            "Wear loose, soft clothing if lesions are located along waistbands or bra straps.",
            "If cosmetically bothersome or irritated by clothing, consult a doctor for simple cryo-removal."
        ],
        "when_to_see_doctor": [
            "Sudden emergence of dozens of itchy dark spots over a few weeks (Leser-Trélat sign).",
            "A lesion bleeds, becomes intensely painful, or changes rapidly in border symmetry."
        ],
        "medical_disclaimer": "While benign, seborrheic keratoses can mimic melanoma in appearance. A clinical dermoscopy exam provides definitive reassurance."
    },
    {
        "id": "dermatofibroma",
        "name": "Dermatofibroma",
        "category": "Benign",
        "risk_level": "Low",
        "overview": "A common, harmless, firm nodule located within the deeper dermis layer, frequently occurring on the lower legs of young to middle-aged adults. Often represents a benign fibrous reaction to minor skin trauma such as an insect bite or razor nick.",
        "symptoms": [
            "Small (3mm to 10mm), firm, button-like bump beneath the skin surface",
            "Color ranges from pinkish-brown to dark brown or purple",
            "Characteristic positive 'dimple sign' (skin dimples inward when squeezed between thumb and forefinger)",
            "Generally asymptomatic, though occasionally mildly tender when pressed"
        ],
        "risk_factors": [
            "More common in adult women",
            "Previous minor skin injury (arthropod bite, superficial puncture, shaving nick)"
        ],
        "safe_precautions": [
            "Reassurance: Dermatofibromas are completely benign and require no excision.",
            "Take care when shaving over the elevated area to prevent accidental cuts.",
            "Moisturize surrounding skin to prevent superficial dryness.",
            "Leave untreated unless severely inflamed or constantly irritated by footwear or clothing."
        ],
        "when_to_see_doctor": [
            "Significant rapid growth, spontaneous bleeding, or ulceration.",
            "Lesion does not exhibit the classic dimple sign or causes severe unprovoked pain."
        ],
        "medical_disclaimer": "Definitive clinical confirmation by a dermatologist avoids unnecessary biopsies."
    },
    {
        "id": "eczema-atopic-dermatitis",
        "name": "Eczema (Atopic Dermatitis)",
        "category": "Inflammatory / Chronic",
        "risk_level": "Low to Moderate",
        "overview": "A chronic, recurring inflammatory skin condition characterized by dry, itchy, erythematous skin patches and an impaired epidermal barrier. Common in children but can persist into or start in adulthood.",
        "symptoms": [
            "Intense itching (pruritus), often worsening at night",
            "Dry, red, inflamed, cracked skin patches (especially in skin creases: elbows, knees, neck)",
            "Tiny fluid-filled vesicles that may weep and crust when scratched",
            "Thickened, leathery skin (lichenification) from chronic rubbing"
        ],
        "risk_factors": [
            "Personal or family history of atopic conditions (asthma, allergic rhinitis, food allergies)",
            "Genetic mutations in the filaggrin gene affecting epidermal barrier integrity",
            "Environmental allergens, harsh soaps, cold dry weather, and emotional stress"
        ],
        "safe_precautions": [
            "Bathe in lukewarm (not hot) water, keeping baths under 10 minutes.",
            "Apply thick, bland, fragrance-free emollient cream or ointment immediately after bathing ('soak and seal').",
            "Use hypoallergenic, soap-free cleansers without perfumes or dyes.",
            "Wear soft, breathable cotton clothing and avoid rough wool or synthetic fabrics.",
            "Keep fingernails trimmed short to prevent scratch trauma and secondary bacterial infections.",
            "Maintain indoor humidity with a cool mist humidifier during dry winter months."
        ],
        "when_to_see_doctor": [
            "Signs of secondary infection (yellow golden crusting, honey-colored oozing, fever).",
            "Itching is so severe it prevents sleeping or daily activities.",
            "Rashes do not respond to gentle non-fragranced moisturizers and lifestyle measures."
        ],
        "medical_disclaimer": "Never use over-the-counter prescription-strength steroid creams without physician supervision. Consult a doctor for medical management."
    },
    {
        "id": "psoriasis",
        "name": "Psoriasis (Plaque Psoriasis)",
        "category": "Autoimmune / Chronic",
        "risk_level": "Moderate",
        "overview": "An immune-mediated chronic inflammatory disease that speeds up the growth cycle of skin cells, causing rapid accumulation of keratinocytes that form thick, silvery scales and itchy, dry red plaques.",
        "symptoms": [
            "Well-demarcated raised red plaques covered with silvery-white adherent scales",
            "Most commonly found on elbows, knees, scalp, lower back, and buttocks",
            "Pinpoint bleeding when scales are scraped off (Auspitz sign)",
            "Pitted, ridged, or discolored nails (psoriatic nail dystrophy)",
            "Occasional joint stiffness or pain (psoriatic arthritis in up to 30% of patients)"
        ],
        "risk_factors": [
            "Genetic susceptibility and positive family history",
            "Immune system dysregulation (overactive T-cells and inflammatory cytokines)",
            "Triggers: Skin trauma (Koebner phenomenon), streptococcal throat infections, stress, cold weather"
        ],
        "safe_precautions": [
            "Keep skin well-hydrated with heavy ceramide-rich creams and petroleum-based balms.",
            "Take short warm colloidal oatmeal or Epsom salt baths to soothe irritated plaques.",
            "Avoid scratching or peeling scales forcibly, which triggers worsening inflammation.",
            "Manage systemic stress through mindfulness, adequate sleep, and gentle exercise.",
            "Maintain moderate, protected, gradual sunlight exposure (check with your doctor regarding phototherapy)."
        ],
        "when_to_see_doctor": [
            "Psoriasis covers extensive body surface area or becomes generalized erythrodermic psoriasis.",
            "Joint pain, swelling, or morning stiffness in fingers or spine.",
            "Topical moisturizing measures fail to keep symptoms under control."
        ],
        "medical_disclaimer": "Prescription therapies (biologics, phototherapy, topicals) require comprehensive specialist evaluation. No prescription is provided here."
    },
    {
        "id": "acne-vulgaris",
        "name": "Acne Vulgaris",
        "category": "Inflammatory / Follicular",
        "risk_level": "Low",
        "overview": "A common disorder of the pilosebaceous units (hair follicles and oil glands). Excess sebum production, follicular hyperkeratinization, Cutibacterium acnes colonization, and inflammation lead to comedones, papules, and pustules.",
        "symptoms": [
            "Closed comedones (whiteheads) and open comedones (blackheads)",
            "Inflammatory red papules and pus-filled pustules",
            "Deeper tender nodules and cystic lesions in moderate-to-severe cases",
            "Common distribution on face, forehead, chest, upper back, and shoulders"
        ],
        "risk_factors": [
            "Hormonal fluctuations (puberty, menstrual cycle, PCOS, pregnancy)",
            "Use of comedogenic cosmetics, heavy oily hair products, or occlusive skin gear",
            "High glycemic-index diets and dairy consumption in susceptible individuals",
            "Mechanical friction from helmets, masks, tight collars, or phone screens"
        ],
        "safe_precautions": [
            "Wash face twice daily with a gentle, non-stripping foaming cleanser and lukewarm water.",
            "Choose skincare, sunscreens, and makeup labeled 'non-comedogenic' and 'oil-free'.",
            "Never pick, pop, or squeeze pimples, which forces inflammation deeper and causes permanent scarring.",
            "Shampoo hair regularly, especially if scalp is oily, keeping hair off the forehead and face.",
            "Clean mobile phones, pillowcases, and hats regularly to prevent bacterial transfer."
        ],
        "when_to_see_doctor": [
            "Development of painful deep cysts or nodules.",
            "Presence of post-inflammatory hyperpigmentation or pitted scarring.",
            "Acne causes psychological distress or fails to improve after 8 weeks of gentle non-comedogenic care."
        ],
        "medical_disclaimer": "Severe cystic acne requires dermatological prescription management. Educational non-prescriptive advice only."
    }
]


def list_diseases(search: Optional[str] = None, category: Optional[str] = None) -> List[Dict[str, Any]]:
    results = DISEASE_CATALOG
    if category and category.lower() != "all":
        results = [d for d in results if d.get("category", "").lower() == category.lower()]
    if search:
        q = search.strip().lower()
        results = [
            d for d in results
            if q in d.get("name", "").lower()
            or q in d.get("overview", "").lower()
            or any(q in s.lower() for s in d.get("symptoms", []))
            or any(q in p.lower() for p in d.get("safe_precautions", []))
        ]
    return results


def get_disease_by_id(disease_id: str) -> Optional[Dict[str, Any]]:
    for d in DISEASE_CATALOG:
        if d.get("id") == disease_id:
            return d
    return None

