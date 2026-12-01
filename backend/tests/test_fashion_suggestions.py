import pytest

from backend.fashion_suggestions import (
    generate_fashion_suggestion,
    generate_color_palettes,
    generate_fabric_recommendations,
    generate_occasion_recommendations,
    generate_complete_design,
)


def test_basic_fashion_suggestion():
    result = generate_fashion_suggestion(
        "Elegant red silk dress"
    )

    assert result["garment"] == "Dress"
    assert result["fabric"] == "Silk"
    assert result["color"] == "#B22222"
    assert result["description"]


def test_color_palette_generation():
    result = generate_color_palettes(
        user_description="Elegant summer evening dress",
        garment="Dress",
        season="Summer",
    )

    assert result["total_palettes"] == 3

    for palette in result["palettes"]:
        assert len(palette["colors"]) == 5
        assert palette["name"]
        assert palette["recommended_color"] in palette["colors"]


def test_fabric_recommendations():
    result = generate_fabric_recommendations(
        user_description="Elegant silk evening dress",
        garment="Dress",
    )

    assert result["total_recommendations"] == 3

    for recommendation in result["recommendations"]:
        assert recommendation["fabric"] in [
            "Cotton", "Silk", "Denim", "Leather"
        ]

        assert recommendation["pattern"] in [
            "Solid",
            "Stripes",
            "Floral",
            "Plaid",
            "Polka Dots",
        ]

        assert recommendation["care_instructions"]


@pytest.mark.parametrize(
    "occasion",
    [
        "wedding",
        "party",
        "office",
        "beach",
        "date",
        "casual",
        "evening",
        "winter",
        "formal",
    ],
)
def test_occasion_recommendations(occasion):
    result = generate_occasion_recommendations(
        occasion=occasion
    )

    assert result["occasion"] == occasion
    assert result["total_recommendations"] == 3


@pytest.mark.parametrize(
    "prompt,garment,fabric,size,fit",
    [
        (
            "Burgundy silk dress with floral pattern, slim fit and medium size",
            "Dress", "Silk", "M", "Slim"
        ),
        (
            "Black leather oversized jacket with long sleeves and XL size",
            "Jacket", "Leather", "XL", "Oversized"
        ),
        (
            "Blue denim pants with relaxed fit and large size",
            "Pants", "Denim", "L", "Relaxed"
        ),
        (
            "White cotton shirt with stripes and regular fit in small size",
            "Shirt", "Cotton", "S", "Regular"
        ),
        (
            "Pink silk floral skirt with slim fit in XS size",
            "Skirt", "Silk", "XS", "Slim"
        ),
    ],
)
def test_complete_design(
    prompt, garment, fabric, size, fit
):
    result = generate_complete_design(prompt)

    assert result["total_designs"] == 3

    for design in result["designs"]:
        assert design["garment"] == garment
        assert design["fabric"] == fabric
        assert design["size"] == size
        assert design["fit"] == fit


@pytest.mark.parametrize("prompt", ["", " ", "   "])
def test_empty_complete_design(prompt):
    with pytest.raises(ValueError):
        generate_complete_design(prompt)


def test_invalid_occasion():
    with pytest.raises(ValueError):
        generate_occasion_recommendations(
            occasion="invalid"
        )


def test_complete_design_defaults():
    result = generate_complete_design(
        "Create a stylish outfit for a summer beach vacation"
    )

    assert result["total_designs"] == 3
    assert result["occasion"] == "beach"
    assert result["season"] == "Summer"

    for design in result["designs"]:
        assert design["size"] == "M"
        assert design["color"].startswith("#")
        assert design["description"]
        assert design["styling_tip"]
        assert design["care_instructions"]


def test_default_rose_color():
    result = generate_fashion_suggestion(
        "Elegant silk dress"
    )

    assert result["color"] == "#A53D78"


def test_custom_hex_color():
    result = generate_color_palettes(
        user_description="Create a dress in #12ab34"
    )

    assert result["preferred_color"] == "#12AB34"


def test_color_palette_fall_season():
    result = generate_color_palettes(
        user_description="Elegant dress",
        season="Fall",
    )

    assert result["season"] == "Autumn"


def test_fabric_fall_season():
    result = generate_fabric_recommendations(
        user_description="Comfortable jacket",
        season="Fall",
    )

    assert result["season"] == "Autumn"


def test_occasion_fall_season():
    result = generate_occasion_recommendations(
        occasion="casual",
        season="Fall",
    )

    assert result["season"] == "Autumn"
