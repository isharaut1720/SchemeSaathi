import re


def check_eligibility(profile, schemes):
    """
    Keyword-based government scheme discovery.

    This is a recommendation aid, not an official eligibility decision.
    """

    # Support both structured profiles and free-text user descriptions.
    if isinstance(profile, str):
        profile = {"interest": profile}

    profile_text = " ".join(
        str(value) for value in profile.values() if value
    ).lower()

    state = str(profile.get("state", "")).strip().lower()

    # Identify user interests.
    interests = {
        "education": [
            "student", "college", "school", "education", "scholarship",
            "study", "studies", "university", "b.tech", "engineering",
            "higher studies", "tuition", "academic"
        ],
        "agriculture": [
            "farmer", "farming", "agriculture", "agricultural",
            "crop", "cultivation", "kisan"
        ],
        "women": [
            "woman", "women", "female", "girl", "mother",
            "pregnant", "women welfare"
        ],
        "health": [
            "health", "medical", "hospital", "treatment",
            "healthcare", "medicine"
        ],
        "employment": [
            "job", "employment", "unemployment", "self-employment",
            "business", "entrepreneur", "startup"
        ],
        "housing": [
            "house", "housing", "home", "construction",
            "homeless", "shelter"
        ],
        "financial": [
            "income support",
            "loan",
            "business loan",
            "self-employment loan",
            "agricultural loan",
            "farmer loan"
        ]
    }

    detected_interests = []

    for category, keywords in interests.items():
        if any(keyword in profile_text for keyword in keywords):
            detected_interests.append(category)

    # Add schemes that match the user's requirements.
    matches = []

    for scheme in schemes:

        name = str(scheme.get("name", ""))
        category = str(scheme.get("category", ""))
        level = str(scheme.get("level_name", ""))

        # Exclude temporary test entries.
        if any(word in name.lower() for word in ["demo", "test"]):
            continue

        scheme_text = " ".join([
            name,
            category,
            level,
            str(scheme.get("description", "")),
            str(scheme.get("eligibility", "")),
            str(scheme.get("benefits", ""))
        ]).lower()

        score = 0
        reasons = []

        # Match user interests with scheme information.
        for interest in detected_interests:

            keywords = interests[interest]

            if any(keyword in scheme_text for keyword in keywords):
                score += 3
                reasons.append(
                    f"The scheme appears related to your {interest} interests."
                )

            # Category-based matching.
            if interest in category.lower():
                score += 3

        # Location matching.
        if state:
            if state in scheme_text:
                score += 3
                reasons.append(
                    "The scheme information mentions your selected state."
                )

            elif level.lower() in ["central", "central government"]:
                score += 1
                reasons.append(
                    "This is a Central Government scheme that may be available in your state."
                )

        # Broad discovery portal.
        if "myscheme" in name.lower():
            score += 1
            reasons.append(
                "This portal can help explore schemes across multiple categories."
            )

        # Only include schemes with meaningful relevance.
        if score >= 3:

            matches.append({
                "scheme": scheme,
                "score": score,
                "match_level": (
                    "Strong potential match" if score >= 6
                    else "Potential match"
                ),
                "reasons": reasons,
                "notice": (
                    "This is a preliminary keyword-based discovery result, "
                    "not confirmation of eligibility. Verify all conditions "
                    "on the official scheme website."
                )
            })

    # Show the most relevant schemes first.
    matches.sort(key=lambda item: item["score"], reverse=True)

    # Limit results to the five most relevant schemes.
    results = matches[:5]

    return {
        "results": results,
        "disclaimer": (
            "These recommendations are preliminary keyword-based matches. "
            "They do not confirm eligibility. The official scheme authority "
            "makes the final decision."
        )
    }