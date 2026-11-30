
import hashlib
import re


GARMENT_KEYWORDS = {
    "Dress": ["dress", "gown", "maxi", "sundress"],
    "Jacket": ["jacket", "blazer", "coat", "hoodie"],
    "Shirt": ["shirt", "blouse", "top", "t-shirt"],
    "Skirt": ["skirt"],
    "Pants": ["pants", "trousers", "jeans", "leggings"],
}

FABRIC_KEYWORDS = {
    "Silk": ["silk", "satin"],
    "Denim": ["denim", "jeans"],
    "Leather": ["leather", "suede"],
    "Cotton": ["cotton", "linen"],
}

COLORS = {
    "burgundy": "#800020",
    "navy blue": "#1B365D",
    "lavender": "#B57EDC",
    "beige": "#D6C2A1",
    "gold": "#D4AF37",
    "teal": "#008080",
    "red": "#B22222",
    "blue": "#4779C7",
    "green": "#42856A",
    "black": "#29252B",
    "white": "#F4F0EB",
    "pink": "#A53D78",
    "rose": "#A53D78",
    "yellow": "#E5B93D",
    "purple": "#8054A8",
    "orange": "#E27D38",
    "brown": "#8B5A3C",
    "gray": "#808080",
    "grey": "#808080",
}

OCCASIONS = {
    "wedding": "a wedding celebration",
    "party": "a stylish party",
    "office": "a professional office setting",
    "work": "a polished workday look",
    "summer": "a relaxed summer outing",
    "winter": "a cozy winter occasion",
    "evening": "an elegant evening event",
    "formal": "a formal gathering",
    "casual": "a casual day out",
    "date": "a special date night",
}

STYLES = {
    "vintage": "vintage-inspired",
    "minimalist": "minimalist",
    "modern": "modern",
    "elegant": "elegant",
    "sporty": "sporty",
    "bohemian": "bohemian",
    "boho": "bohemian",
    "classic": "classic",
    "luxury": "luxurious",
    "chic": "chic",
}


def contains_keyword(text: str, keyword: str) -> bool:
    pattern = rf"\b{re.escape(keyword)}\b"
    return re.search(pattern, text) is not None


def detect_option(
    prompt: str,
    options: dict[str, list[str]],
    default: str,
) -> str:
    for option, keywords in options.items():
        if any(
            contains_keyword(prompt, keyword)
            for keyword in keywords
        ):
            return option

    return default


def detect_color(prompt: str) -> tuple[str, str]:
    for name, hex_value in COLORS.items():
        if contains_keyword(prompt, name):
            return name, hex_value

    return "rose", "#A53D78"


def detect_label(
    prompt: str,
    options: dict[str, str],
    default: str,
) -> str:
    for keyword, value in options.items():
        if contains_keyword(prompt, keyword):
            return value

    return default


def generate_fashion_suggestion(
    user_description: str,
) -> dict[str, str]:
    prompt = user_description.strip().lower()

    garment = detect_option(
        prompt,
        GARMENT_KEYWORDS,
        "Dress",
    )

    fabric = detect_option(
        prompt,
        FABRIC_KEYWORDS,
        "Cotton",
    )

    color_name, color = detect_color(prompt)

    occasion = detect_label(
        prompt,
        OCCASIONS,
        "everyday fashion",
    )

    style = detect_label(
        prompt,
        STYLES,
        "contemporary",
    )

    descriptions = [
        (
            f"A {style} {color_name} {fabric.lower()} "
            f"{garment.lower()} created for {occasion}. "
            f"The design features a refined silhouette "
            f"and thoughtfully balanced details."
        ),
        (
            f"This {color_name} {garment.lower()} "
            f"combines {fabric.lower()} fabric with "
            f"a {style} aesthetic. "
            f"Designed for {occasion}, it brings "
            f"comfort and personality together."
        ),
        (
            f"Discover a {style} approach to "
            f"{occasion} with this {color_name} "
            f"{fabric.lower()} {garment.lower()}. "
            f"Its clean proportions create "
            f"a versatile fashion statement."
        ),
    ]

    digest = hashlib.sha256(
        prompt.encode("utf-8")
    ).digest()

    index = (
        int.from_bytes(digest[:4], "big")
        % len(descriptions)
    )

    description = descriptions[index]

    return {
        "garment": garment,
        "color": color,
        "fabric": fabric,
        "description": description,
    }

# ==========================================
# SPRINT 10 - TASK 1
# COLOR PALETTE RECOMMENDATIONS
# ==========================================

COLOR_PALETTES = [
    {
        "id": "spring-bloom",
        "name": "Spring Bloom",
        "description": "Fresh pastel shades inspired by spring flowers.",
        "colors": ["#F4B8C5", "#CDB4DB", "#B7D7A8", "#FFF1D0", "#A2D2FF"],
        "tags": ["spring", "floral", "pastel", "casual", "dress", "skirt"],
    },
    {
        "id": "summer-elegance",
        "name": "Summer Elegance",
        "description": "Light and sophisticated colors for warm-weather fashion.",
        "colors": ["#F2C6C2", "#FFF1DF", "#C5A46D", "#879B85", "#AF777E"],
        "tags": ["summer", "elegant", "dress", "evening", "wedding", "date"],
    },
    {
        "id": "autumn-earth",
        "name": "Autumn Earth",
        "description": "Warm earthy tones inspired by autumn leaves.",
        "colors": ["#A0522D", "#C97B63", "#D4A373", "#6B705C", "#E9D8A6"],
        "tags": ["autumn", "fall", "bohemian", "vintage", "jacket", "casual"],
    },
    {
        "id": "winter-luxury",
        "name": "Winter Luxury",
        "description": "Deep, rich colors for sophisticated winter outfits.",
        "colors": ["#1B365D", "#800020", "#36454F", "#D8D8D8", "#F5F5F5"],
        "tags": ["winter", "luxury", "formal", "jacket", "coat", "classic"],
    },
    {
        "id": "royal-evening",
        "name": "Royal Evening",
        "description": "Rich jewel tones for glamorous evening occasions.",
        "colors": ["#172B50", "#783C66", "#D4AF37", "#F4EBDD", "#252525"],
        "tags": ["evening", "formal", "luxury", "party", "elegant", "dress"],
    },
    {
        "id": "modern-minimalist",
        "name": "Modern Minimalist",
        "description": "Timeless neutral colors for a contemporary look.",
        "colors": ["#E7D9CB", "#B9A89A", "#F8F5F0", "#6E6259", "#353535"],
        "tags": ["minimalist", "modern", "office", "work", "classic", "shirt", "pants"],
    },
    {
        "id": "wedding-romance",
        "name": "Wedding Romance",
        "description": "Romantic blush, lavender and champagne tones.",
        "colors": ["#E8B4B8", "#D8B4E2", "#F7E7CE", "#9CAF88", "#B76E79"],
        "tags": ["wedding", "romantic", "dress", "elegant", "spring", "date"],
    },
    {
        "id": "office-chic",
        "name": "Office Chic",
        "description": "Professional shades for polished workplace outfits.",
        "colors": ["#243447", "#595959", "#C4B7A6", "#F5F5F0", "#526D82"],
        "tags": ["office", "work", "professional", "formal", "shirt", "pants", "jacket"],
    },
    {
        "id": "party-glam",
        "name": "Party Glam",
        "description": "Bold statement colors for celebrations and nightlife.",
        "colors": ["#C2185B", "#6A1B9A", "#D4AF37", "#1565C0", "#212121"],
        "tags": ["party", "glam", "bold", "evening", "dress", "skirt"],
    },
    {
        "id": "bohemian-dream",
        "name": "Bohemian Dream",
        "description": "Natural shades for free-spirited fashion.",
        "colors": ["#BC6C25", "#DDA15E", "#606C38", "#FEFAE0", "#9C6644"],
        "tags": ["bohemian", "boho", "vintage", "casual", "autumn", "skirt"],
    },
    {
        "id": "coastal-breeze",
        "name": "Coastal Breeze",
        "description": "Refreshing ocean-inspired summer colors.",
        "colors": ["#0077B6", "#90E0EF", "#CAF0F8", "#F5E6CC", "#48CAE4"],
        "tags": ["summer", "beach", "casual", "shirt", "dress", "blue"],
    },
    {
        "id": "street-style",
        "name": "Urban Street Style",
        "description": "Modern contrasting shades for streetwear.",
        "colors": ["#212121", "#757575", "#F5F5F5", "#556B2F", "#D97706"],
        "tags": ["sporty", "streetwear", "modern", "jacket", "pants", "casual"],
    },
    {
        "id": "vintage-rose",
        "name": "Vintage Rose",
        "description": "Muted romantic colors inspired by vintage fashion.",
        "colors": ["#B76E79", "#D6A5A5", "#C9B79C", "#7D8471", "#F3E5D8"],
        "tags": ["vintage", "classic", "romantic", "dress", "skirt", "date"],
    },
    {
        "id": "classic-monochrome",
        "name": "Classic Monochrome",
        "description": "Elegant grayscale shades for timeless fashion.",
        "colors": ["#171717", "#404040", "#737373", "#BFBFBF", "#F5F5F5"],
        "tags": ["minimalist", "classic", "formal", "office", "black", "white", "modern"],
    },
    {
        "id": "tropical-sunset",
        "name": "Tropical Sunset",
        "description": "Vibrant sunset-inspired colors for playful fashion.",
        "colors": ["#FF6B6B", "#FF9F43", "#FFD166", "#2A9D8F", "#E76F51"],
        "tags": ["summer", "tropical", "beach", "party", "bold", "dress"],
    },
]


def detect_season(prompt: str) -> str:
    seasons = {
        "spring": "Spring",
        "summer": "Summer",
        "autumn": "Autumn",
        "fall": "Autumn",
        "winter": "Winter",
    }

    return detect_label(prompt, seasons, "All Seasons")


def detect_preferred_color(prompt: str) -> str | None:
    hex_match = re.search(r"#[0-9a-fA-F]{6}\b", prompt)

    if hex_match:
        return hex_match.group().upper()

    color_names = sorted(COLORS, key=len, reverse=True)

    for name in color_names:
        if contains_keyword(prompt, name):
            return COLORS[name]

    return None


def calculate_palette_score(
    palette: dict,
    prompt: str,
    garment: str,
    season: str,
    occasion: str,
    style: str,
) -> int:

    score = 0

    for tag in palette["tags"]:

        if contains_keyword(prompt, tag):
            score += 4

        if tag == garment.lower():
            score += 2

        if tag == season.lower():
            score += 5

        if contains_keyword(occasion.lower(), tag):
            score += 4

        if contains_keyword(style.lower(), tag):
            score += 3

    return score


def include_preferred_color(
    colors: list[str],
    preferred_color: str | None,
) -> list[str]:

    normalized_colors = [color.upper() for color in colors]

    if not preferred_color:
        return normalized_colors[:5]

    updated_colors = [preferred_color.upper()]

    for color in normalized_colors:
        if color not in updated_colors:
            updated_colors.append(color)

    return updated_colors[:5]


def generate_color_palettes(
    user_description: str,
    garment: str | None = None,
    season: str | None = None,
    occasion: str | None = None,
    variation: int = 0,
) -> dict:

    prompt = user_description.strip().lower()

    selected_garment = (
        garment.strip()
        if garment and garment.strip()
        else detect_option(prompt, GARMENT_KEYWORDS, "Dress")
    )

    selected_season = (
        season.strip()
        if season and season.strip()
        else detect_season(prompt)
    )

    if selected_season.lower() == "fall":
        selected_season = "Autumn"

    selected_occasion = (
        occasion.strip()
        if occasion and occasion.strip()
        else detect_label(prompt, OCCASIONS, "everyday fashion")
    )

    selected_style = detect_label(
        prompt,
        STYLES,
        "contemporary",
    )

    preferred_color = detect_preferred_color(prompt)

    ranked_palettes = []

    for palette in COLOR_PALETTES:

        score = calculate_palette_score(
            palette,
            prompt,
            selected_garment,
            selected_season,
            selected_occasion,
            selected_style,
        )

        ranked_palettes.append({
            "palette": palette,
            "score": score,
        })

    def ranking_key(item: dict) -> tuple[int, int]:

        seed = (
            f"{prompt}|{selected_garment}|"
            f"{selected_season}|{selected_occasion}|"
            f"{item['palette']['id']}"
        )

        digest = hashlib.sha256(seed.encode("utf-8")).digest()

        tie_breaker = int.from_bytes(digest[:4], "big")

        return (-item["score"], tie_breaker)

    ranked_palettes.sort(key=ranking_key)

    candidate_palettes = ranked_palettes[:6]

    if candidate_palettes:

        offset = max(0, variation) % len(candidate_palettes)

        candidate_palettes = (
            candidate_palettes[offset:]
            + candidate_palettes[:offset]
        )

    selected_palettes = candidate_palettes[:3]

    recommendations = []

    for item in selected_palettes:

        palette = item["palette"]

        colors = include_preferred_color(
            palette["colors"],
            preferred_color,
        )

        recommendations.append({
            "id": palette["id"],
            "name": palette["name"],
            "description": palette["description"],
            "colors": colors,
            "recommended_color": colors[0],
            "tags": palette["tags"],
        })

    return {
        "garment": selected_garment,
        "season": selected_season,
        "occasion": selected_occasion,
        "style": selected_style,
        "preferred_color": preferred_color,
        "variation": variation,
        "total_palettes": len(recommendations),
        "palettes": recommendations,
    }



# ==========================================
# SPRINT 10 - TASK 2
# FABRIC AND PATTERN RECOMMENDATIONS
# ==========================================

FABRIC_PROFILES = {
    "Cotton": {
        "description": "Soft, comfortable and breathable.",
        "seasons": ["Spring", "Summer"],
        "garments": ["Dress", "Shirt", "Skirt", "Pants"],
        "tags": ["casual", "beach", "summer", "comfortable", "everyday"],
        "care": "Machine wash gently according to the care label.",
    },
    "Silk": {
        "description": "Smooth, luxurious and elegant with a flowing appearance.",
        "seasons": ["Spring", "Summer", "Autumn"],
        "garments": ["Dress", "Shirt", "Skirt"],
        "tags": ["elegant", "evening", "wedding", "formal", "luxury", "date", "party"],
        "care": "Follow the care label; delicate washing or dry cleaning may be needed.",
    },
    "Denim": {
        "description": "Durable and structured with a timeless casual appearance.",
        "seasons": ["Spring", "Autumn", "Winter"],
        "garments": ["Jacket", "Pants", "Skirt", "Shirt"],
        "tags": ["casual", "streetwear", "modern", "vintage", "everyday"],
        "care": "Wash inside out in cold water according to the care label.",
    },
    "Leather": {
        "description": "Bold and structured with a premium appearance.",
        "seasons": ["Autumn", "Winter"],
        "garments": ["Jacket", "Pants", "Skirt"],
        "tags": ["bold", "modern", "streetwear", "party", "luxury", "winter"],
        "care": "Use appropriate leather care products and avoid soaking.",
    },
}


PATTERN_PROFILES = {
    "Solid": {
        "description": "A clean and timeless single-color appearance.",
        "tags": ["minimalist", "elegant", "formal", "office", "classic", "evening", "modern"],
    },
    "Stripes": {
        "description": "A contemporary pattern with visual contrast.",
        "tags": ["modern", "casual", "office", "classic", "summer", "sporty"],
    },
    "Floral": {
        "description": "A romantic pattern inspired by flowers and nature.",
        "tags": ["spring", "summer", "romantic", "wedding", "bohemian", "beach", "date"],
    },
    "Plaid": {
        "description": "A classic checked pattern with a structured appearance.",
        "tags": ["autumn", "winter", "vintage", "classic", "casual", "office"],
    },
    "Polka Dots": {
        "description": "A playful pattern with a charming retro aesthetic.",
        "tags": ["vintage", "party", "casual", "spring", "summer", "date"],
    },
}


PATTERN_KEYWORDS = {
    "Solid": ["solid", "plain", "single color"],
    "Stripes": ["stripes", "striped", "stripe"],
    "Floral": ["floral", "flower", "flowers"],
    "Plaid": ["plaid", "checked", "checkered", "tartan"],
    "Polka Dots": ["polka dots", "polka dot", "dotted"],
}


def generate_fabric_recommendations(
    user_description: str,
    garment: str | None = None,
    season: str | None = None,
    occasion: str | None = None,
    variation: int = 0,
) -> dict:

    prompt = user_description.strip().lower()

    selected_garment = garment or detect_option(
        prompt,
        GARMENT_KEYWORDS,
        "Dress",
    )

    selected_season = season or detect_season(prompt)

    if selected_season.lower() == "fall":
        selected_season = "Autumn"

    occasion_options = {
        "wedding": "wedding",
        "evening": "evening",
        "party": "party",
        "office": "office",
        "work": "office",
        "formal": "formal",
        "date": "date",
        "beach": "beach",
        "casual": "casual",
    }

    selected_occasion = occasion or detect_label(
        prompt,
        occasion_options,
        "everyday",
    )

    selected_style = detect_label(
        prompt,
        STYLES,
        "contemporary",
    )

    preferred_fabric = detect_option(
        prompt,
        FABRIC_KEYWORDS,
        "",
    )

    preferred_pattern = detect_option(
        prompt,
        PATTERN_KEYWORDS,
        "",
    )

    context = (
        f"{prompt} {selected_season} "
        f"{selected_occasion} {selected_style}"
    ).lower()

    recommendations = []

    for fabric, fabric_profile in FABRIC_PROFILES.items():

        fabric_score = 0

        if selected_garment in fabric_profile["garments"]:
            fabric_score += 5

        if selected_season in fabric_profile["seasons"]:
            fabric_score += 4

        if fabric == preferred_fabric:
            fabric_score += 12

        for tag in fabric_profile["tags"]:
            if contains_keyword(context, tag):
                fabric_score += 3

        for pattern, pattern_profile in PATTERN_PROFILES.items():

            pattern_score = 0

            for tag in pattern_profile["tags"]:
                if contains_keyword(context, tag):
                    pattern_score += 3

            if pattern == preferred_pattern:
                pattern_score += 12

            compatibility_score = 0

            if fabric == "Silk" and pattern == "Solid":
                compatibility_score += 3

            if fabric == "Cotton" and pattern == "Floral":
                compatibility_score += 3

            if fabric == "Denim" and pattern == "Solid":
                compatibility_score += 3

            if fabric == "Leather":
                if pattern == "Solid":
                    compatibility_score += 4
                else:
                    compatibility_score -= 4

            total_score = (
                fabric_score
                + pattern_score
                + compatibility_score
            )

            recommendations.append({
                "id": f"{fabric.lower()}-{pattern.lower().replace(' ', '-')}",
                "fabric": fabric,
                "pattern": pattern,
                "description": (
                    f"{fabric_profile['description']} "
                    f"{pattern_profile['description']}"
                ),
                "care_instructions": fabric_profile["care"],
                "score": total_score,
            })

    recommendations.sort(
        key=lambda item: item["score"],
        reverse=True,
    )

    candidates = recommendations[:6]

    if candidates:
        offset = max(0, variation) % len(candidates)

        candidates = (
            candidates[offset:]
            + candidates[:offset]
        )

    selected_recommendations = candidates[:3]

    return {
        "garment": selected_garment,
        "season": selected_season,
        "occasion": selected_occasion,
        "style": selected_style,
        "preferred_fabric": preferred_fabric or None,
        "preferred_pattern": preferred_pattern or None,
        "variation": variation,
        "total_recommendations": len(selected_recommendations),
        "recommendations": selected_recommendations,
    }



# ==========================================
# SPRINT 10 - TASK 3
# OCCASION-BASED FASHION RECOMMENDATIONS
# ==========================================

OCCASION_PROFILES = {
    "wedding": {
        "name": "Wedding",
        "garments": ["Dress", "Skirt", "Shirt"],
        "style": "elegant romantic",
        "fit": "Regular",
        "sleeve_length": "Short",
        "styling_tip": "Pair with delicate jewelry and elegant accessories.",
    },
    "party": {
        "name": "Party",
        "garments": ["Dress", "Jacket", "Skirt"],
        "style": "bold modern luxury",
        "fit": "Slim",
        "sleeve_length": "Sleeveless",
        "styling_tip": "Add statement accessories for a glamorous appearance.",
    },
    "office": {
        "name": "Office",
        "garments": ["Shirt", "Jacket", "Pants"],
        "style": "classic minimalist formal",
        "fit": "Regular",
        "sleeve_length": "Long",
        "styling_tip": "Choose structured accessories and professional footwear.",
    },
    "beach": {
        "name": "Beach",
        "garments": ["Dress", "Shirt", "Skirt"],
        "style": "casual bohemian summer",
        "fit": "Relaxed",
        "sleeve_length": "Sleeveless",
        "styling_tip": "Pair with comfortable sandals and a lightweight sun hat.",
    },
    "date": {
        "name": "Date Night",
        "garments": ["Dress", "Skirt", "Shirt"],
        "style": "romantic elegant chic",
        "fit": "Slim",
        "sleeve_length": "Short",
        "styling_tip": "Complement the look with subtle accessories.",
    },
    "casual": {
        "name": "Casual",
        "garments": ["Shirt", "Pants", "Jacket"],
        "style": "comfortable casual modern",
        "fit": "Relaxed",
        "sleeve_length": "Short",
        "styling_tip": "Style with sneakers and simple everyday accessories.",
    },
    "evening": {
        "name": "Evening",
        "garments": ["Dress", "Skirt", "Shirt"],
        "style": "elegant luxury formal",
        "fit": "Slim",
        "sleeve_length": "Sleeveless",
        "styling_tip": "Add refined accessories for a sophisticated evening look.",
    },
    "winter": {
        "name": "Winter Outing",
        "garments": ["Jacket", "Pants", "Shirt"],
        "style": "classic winter comfortable",
        "fit": "Relaxed",
        "sleeve_length": "Long",
        "styling_tip": "Complete the look with warm layers, boots and a scarf.",
    },
    "formal": {
        "name": "Formal Event",
        "garments": ["Dress", "Jacket", "Shirt"],
        "style": "formal elegant classic",
        "fit": "Regular",
        "sleeve_length": "Long",
        "styling_tip": "Keep accessories refined and the overall appearance polished.",
    },
}


def generate_occasion_recommendations(
    occasion: str,
    user_description: str = "",
    season: str | None = None,
    garment: str | None = None,
    variation: int = 0,
) -> dict:

    selected_occasion = occasion.strip().lower()

    if selected_occasion not in OCCASION_PROFILES:
        raise ValueError("Unsupported fashion occasion.")

    profile = OCCASION_PROFILES[selected_occasion]

    prompt = user_description.strip().lower()

    selected_season = (
        season
        or (
            "Winter"
            if selected_occasion == "winter"
            else detect_season(prompt)
        )
    )

    if selected_season.lower() == "fall":
        selected_season = "Autumn"

    preferred_color = detect_preferred_color(prompt)

    preferred_garment = garment or detect_option(
        prompt,
        GARMENT_KEYWORDS,
        "",
    )

    if preferred_garment:
        garment_options = [preferred_garment] * 3
    else:
        garment_options = profile["garments"]

    selected_fit = detect_option(
        prompt,
        {
            "Slim": ["slim", "fitted"],
            "Regular": ["regular"],
            "Relaxed": ["relaxed", "loose"],
            "Oversized": ["oversized"],
        },
        profile["fit"],
    )

    selected_sleeve = detect_option(
        prompt,
        {
            "Sleeveless": ["sleeveless"],
            "Three-Quarter": [
                "three-quarter",
                "three quarter",
                "3/4 sleeve",
            ],
            "Long": ["long sleeve", "long sleeves"],
            "Short": ["short sleeve", "short sleeves"],
        },
        profile["sleeve_length"],
    )

    recommendations = []

    for index, selected_garment in enumerate(garment_options):

        context = (
            f"{prompt} "
            f"{profile['style']} "
            f"{selected_occasion} "
            f"{selected_season} "
            f"{selected_garment}"
        )

        palette_result = generate_color_palettes(
            user_description=context,
            garment=selected_garment,
            season=selected_season,
            occasion=selected_occasion,
            variation=variation,
        )

        fabric_result = generate_fabric_recommendations(
            user_description=context,
            garment=selected_garment,
            season=selected_season,
            occasion=selected_occasion,
            variation=variation,
        )

        palette = palette_result["palettes"][
            index % len(palette_result["palettes"])
        ]

        fabric_choice = fabric_result["recommendations"][
            index % len(fabric_result["recommendations"])
        ]

        color = preferred_color or palette["recommended_color"]

        fabric = fabric_choice["fabric"]
        pattern = fabric_choice["pattern"]

        sleeve_length = selected_sleeve

        if selected_garment == "Jacket":
            sleeve_length = "Long"

        elif selected_garment in ["Skirt", "Pants"]:
            sleeve_length = "Sleeveless"

        name = (
            f"{palette['name']} "
            f"{selected_garment}"
        )

        description = (
            f"{name} designed for {profile['name'].lower()}. "
            f"Features {fabric.lower()} fabric, "
            f"a {pattern.lower()} pattern and "
            f"a {selected_fit.lower()} fit. "
            f"{profile['styling_tip']}"
        )

        recommendations.append({
            "id": f"{selected_occasion}-{variation}-{index + 1}",
            "name": name,
            "garment": selected_garment,
            "color": color,
            "fabric": fabric,
            "pattern": pattern,
            "fit": selected_fit,
            "sleeve_length": sleeve_length,
            "description": description,
            "styling_tip": profile["styling_tip"],
            "palette_name": palette["name"],
            "care_instructions": fabric_choice["care_instructions"],
        })

    return {
        "occasion": selected_occasion,
        "occasion_name": profile["name"],
        "season": selected_season,
        "preferred_garment": preferred_garment or None,
        "preferred_color": preferred_color,
        "variation": variation,
        "total_recommendations": len(recommendations),
        "recommendations": recommendations,
    }



# ==========================================
# SPRINT 10 - TASK 4
# COMPLETE AI DESIGN GENERATION
# ==========================================

SIZE_KEYWORDS = {
    "XXL": ["xxl", "2xl", "extra extra large"],
    "XL": ["xl", "extra large"],
    "XS": ["xs", "extra small"],
    "S": ["small", "size s"],
    "M": ["medium", "size m"],
    "L": ["large", "size l"],
}

FIT_KEYWORDS = {
    "Slim": ["slim", "fitted", "bodycon"],
    "Regular": ["regular", "standard fit"],
    "Relaxed": ["relaxed", "loose"],
    "Oversized": ["oversized", "baggy"],
}

SLEEVE_KEYWORDS = {
    "Sleeveless": ["sleeveless", "strapless"],
    "Three-Quarter": [
        "three-quarter",
        "three quarter",
        "3/4 sleeve",
    ],
    "Long": ["long sleeve", "long sleeves"],
    "Short": ["short sleeve", "short sleeves"],
}

DESIGN_OCCASION_KEYWORDS = {
    "wedding": ["wedding", "bridal"],
    "office": ["office", "work", "business"],
    "beach": ["beach", "vacation"],
    "date": ["date night", "romantic date"],
    "party": ["party", "celebration"],
    "evening": ["evening", "night out"],
    "formal": ["formal", "gala"],
    "winter": ["winter outing", "snow"],
    "casual": ["casual", "everyday", "weekend"],
}


def generate_complete_design(
    user_description: str,
    variation: int = 0,
) -> dict:

    original_prompt = user_description.strip()

    if not original_prompt:
        raise ValueError(
            "Please enter a design description."
        )

    prompt = original_prompt.lower()

    # Extract explicitly requested properties.

    preferred_garment = detect_option(
        prompt, GARMENT_KEYWORDS, ""
    )

    preferred_color = detect_preferred_color(prompt)

    preferred_fabric = detect_option(
        prompt, FABRIC_KEYWORDS, ""
    )

    preferred_pattern = detect_option(
        prompt, PATTERN_KEYWORDS, ""
    )

    preferred_size = detect_option(
        prompt, SIZE_KEYWORDS, ""
    )

    preferred_fit = detect_option(
        prompt, FIT_KEYWORDS, ""
    )

    preferred_sleeve = detect_option(
        prompt, SLEEVE_KEYWORDS, ""
    )

    occasion = detect_option(
        prompt,
        DESIGN_OCCASION_KEYWORDS,
        "casual",
    )

    season = detect_season(prompt)

    style = detect_label(
        prompt,
        STYLES,
        "contemporary",
    )

    # Reuse the occasion recommendation engine.

    occasion_result = generate_occasion_recommendations(
        occasion=occasion,
        user_description=original_prompt,
        season=season,
        garment=preferred_garment or None,
        variation=variation,
    )

    recommendations = []

    for index, recommendation in enumerate(
        occasion_result["recommendations"]
    ):

        garment = (
            preferred_garment
            or recommendation["garment"]
        )

        color = (
            preferred_color
            or recommendation["color"]
        )

        fabric = (
            preferred_fabric
            or recommendation["fabric"]
        )

        pattern = (
            preferred_pattern
            or recommendation["pattern"]
        )

        size = preferred_size or "M"

        fit = (
            preferred_fit
            or recommendation["fit"]
        )

        sleeve_length = (
            preferred_sleeve
            or recommendation["sleeve_length"]
        )

        if garment in ["Skirt", "Pants"]:
            sleeve_length = "Sleeveless"

        name = (
            f"{recommendation['palette_name']} "
            f"{garment}"
        )

        description = (
            f"{name}. A {style} "
            f"{garment.lower()} designed for "
            f"{occasion_result['occasion_name'].lower()}. "
            f"Features {fabric.lower()} fabric, "
            f"{pattern.lower()} styling, "
            f"a {fit.lower()} fit and size {size}."
        )

        if garment not in ["Skirt", "Pants"]:
            description += (
                f" Sleeve style: {sleeve_length.lower()}."
            )

        recommendations.append({
            "id": f"complete-{variation}-{index + 1}",
            "name": name,
            "garment": garment,
            "color": color,
            "fabric": fabric,
            "pattern": pattern,
            "size": size,
            "fit": fit,
            "sleeve_length": sleeve_length,
            "description": description,
            "styling_tip": recommendation["styling_tip"],
            "care_instructions": FABRIC_PROFILES[fabric]["care"],
        })

    return {
        "prompt": original_prompt,
        "occasion": occasion,
        "season": season,
        "style": style,
        "variation": variation,
        "detected_preferences": {
            "garment": preferred_garment or None,
            "color": preferred_color,
            "fabric": preferred_fabric or None,
            "pattern": preferred_pattern or None,
            "size": preferred_size or None,
            "fit": preferred_fit or None,
            "sleeve_length": preferred_sleeve or None,
        },
        "total_designs": len(recommendations),
        "designs": recommendations,
    }

