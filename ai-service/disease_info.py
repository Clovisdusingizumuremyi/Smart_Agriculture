"""Informational guidance per class. Deliberately non-prescriptive: no product names or doses.

Keys are matched as substrings of the model's class name (lower case, spaces -> "_"), in the order below,
so more specific keys come first (e.g. "yellow_leaf_curl" before "leaf").
"""

GENERAL = ("Isolate the observation: check several plants across the field, take clear photos, "
           "and report the case to an agricultural officer for confirmation before any treatment.")

GUIDANCE = {
    "healthy": "No disease symptoms were detected in this image. Continue routine scouting every few days.",
    "yellow_leaf_curl": "Yellow leaf curl is a virus spread by whiteflies. Remove infected plants early, control whiteflies "
                        "and use clean seedlings; infected plants cannot be cured.",
    "mosaic_virus": "Mosaic patterns suggest a viral infection, often spread by insects. Remove infected plants and control insect vectors; there is no cure for infected plants.",
    "late_blight": "Late blight thrives in cool, wet weather and spreads fast. Remove badly affected plants, "
                   "avoid overhead irrigation, improve air circulation and ask an officer about an approved control programme.",
    "early_blight": "Early blight causes target-like brown rings on older leaves. Remove infected lower leaves, "
                    "rotate crops and avoid wetting foliage.",
    "northern_leaf_blight": "Northern leaf blight causes long grey-green to tan lesions on maize leaves. Rotate crops, "
                            "bury or remove crop residue and choose resistant varieties next season.",
    "leaf_blight": "Leaf blight causes spreading brown dead areas on leaves. Remove affected leaves, keep good spacing "
                   "for airflow and avoid wetting the foliage.",
    "bacterial_spot": "Bacterial spot causes small dark, water-soaked spots on leaves and fruit. Use clean seed, avoid "
                      "overhead watering and working among wet plants, and rotate crops.",
    "target_spot": "Target spot causes brown spots with rings on leaves. Remove infected leaves, improve airflow and avoid long leaf wetness.",
    "leaf_mold": "Leaf mold grows in humid conditions, with yellow patches on top of leaves and mould underneath. "
                 "Improve ventilation, lower humidity and remove affected leaves.",
    "spider_mite": "Spider mites cause fine yellow speckling and webbing under leaves, especially in hot dry weather. "
                   "Check the undersides of leaves and report heavy infestations.",
    "powdery_mildew": "Powdery mildew forms a white powder on leaves. Improve airflow, avoid excess nitrogen and remove badly affected leaves.",
    "scab": "Scab causes dark, rough spots on leaves and fruit. Remove fallen leaves and infected fruit and prune for better airflow.",
    "black_rot": "Black rot causes dark spots and rotting. Remove infected fruit, leaves and dead wood and keep the area clean.",
    "greening": "Citrus greening is a serious bacterial disease spread by insects. Report it to an agricultural officer quickly; infected trees cannot be cured.",
    "esca": "Esca is a wood disease of grapevines. Remove and destroy infected wood and report it to an agricultural officer.",
    "leaf_scorch": "Leaf scorch causes purple to brown spots that merge on strawberry leaves. Remove old infected leaves and avoid overhead watering.",
    "leaf_spot": "Leaf spots are often fungal or bacterial. Remove affected leaves, avoid working in wet fields "
                 "and keep good spacing for airflow.",
    "rust": "Rust appears as orange-brown pustules. Monitor spread, remove heavily infected leaves and consider resistant varieties next season.",
    "nutrient_deficiency": "Yellowing may indicate nutrient deficiency rather than disease. A soil test is recommended before applying fertilizer.",
    "pest_damage": "Holes or chewed leaf edges suggest insect feeding. Scout for the pest (check undersides of leaves and whorls) and report it.",
}


def guidance_for(label: str) -> str:
    key = label.lower().replace(" ", "_")
    for k, text in GUIDANCE.items():
        if k in key:
            return text + "\n\n" + GENERAL if k != "healthy" else text
    return GENERAL
