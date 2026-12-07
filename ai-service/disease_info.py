"""Informational guidance per class. Deliberately non-prescriptive: no product names or doses."""

GENERAL = ("Isolate the observation: check several plants across the field, take clear photos, "
           "and report the case to an agricultural officer for confirmation before any treatment.")

GUIDANCE = {
    "healthy": "No disease symptoms were detected in this image. Continue routine scouting every few days.",
    "late_blight": "Late blight thrives in cool, wet weather and spreads fast. Remove badly affected plants, "
                   "avoid overhead irrigation, improve air circulation and ask an officer about an approved control programme.",
    "early_blight": "Early blight causes target-like brown rings on older leaves. Remove infected lower leaves, "
                    "rotate crops and avoid wetting foliage.",
    "leaf_spot": "Leaf spots are often fungal or bacterial. Remove affected leaves, avoid working in wet fields "
                 "and keep good spacing for airflow.",
    "rust": "Rust appears as orange-brown pustules. Monitor spread, remove heavily infected leaves and consider resistant varieties next season.",
    "mosaic_virus": "Mosaic patterns suggest a viral infection, often spread by insects. Remove infected plants and control insect vectors; there is no cure for infected plants.",
    "nutrient_deficiency": "Yellowing may indicate nutrient deficiency rather than disease. A soil test is recommended before applying fertilizer.",
    "pest_damage": "Holes or chewed leaf edges suggest insect feeding. Scout for the pest (check undersides of leaves and whorls) and report it.",
}


def guidance_for(label: str) -> str:
    key = label.lower()
    for k, text in GUIDANCE.items():
        if k in key.replace(" ", "_"):
            return text + "\n\n" + GENERAL if k != "healthy" else text
    return GENERAL
