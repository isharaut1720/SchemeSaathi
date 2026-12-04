import os
import time
import logging
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env", override=False)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def answer_question(question, context, language="English"):

    api_key = os.getenv("GEMINI_API_KEY", "").strip()

    if not api_key:
        return {
            "answer": "Gemini API key is not configured. Please check your backend/.env file.",
            "sources": [],
            "mode": "setup"
        }

    if not context.strip():
        context = "No matching scheme documents or records were found in the local knowledge base."

    prompt = f"""
You are a careful Indian Government Scheme information assistant.

Answer in {language}.
Use simple, accessible language.

IMPORTANT RULES:

1. Use only the supplied knowledge-base context for scheme-specific facts.

2. When a user asks for the full form, meaning or expansion
   of an abbreviation, carefully search the knowledge base.

3. If the complete scheme name is available in the context,
   reproduce the EXACT name as written.
   Do not shorten, paraphrase or omit any words.

4. For example, if the context contains:
   "National Means-cum-Merit Scholarship Scheme (NMMS)"
   and the user asks "What is the full form of NMMS?",
   answer:
   "NMMS stands for National Means-cum-Merit Scholarship Scheme."

5. Never guess a full form if it is not supported by the context.

6. Do not invent eligibility rules, income limits, benefit amounts,
   dates, deadlines, documents, phone numbers or application links.

7. If the context does not contain an answer, clearly say that
   you cannot verify it and direct the user to the relevant official source.

8. Distinguish between a possible match and confirmed eligibility.

9. Never claim to submit an application or guarantee approval.

10. Mention relevant source URLs from the context when available.

KNOWLEDGE BASE:
{context}

USER QUESTION:
{question}
"""

    sources = []

    for line in context.splitlines():
        if line.startswith("Official source:"):
            url = line.replace("Official source:", "").strip()

            if url.startswith("https://") and url not in sources:
                sources.append(url)

    try:
        from google import genai

        client = genai.Client(api_key=api_key)

        model = "gemini-flash-lite-latest"

        # Retry temporary server errors
        max_attempts = 3

        for attempt in range(max_attempts):

            try:
                logger.info(
                    "Sending request to Gemini. Attempt %s/%s",
                    attempt + 1,
                    max_attempts
                )

                response = client.models.generate_content(
                    model=model,
                    contents=prompt
                )

                answer = response.text

                if not answer:
                    answer = "I couldn't generate an answer. Please try again."

                return {
                    "answer": answer,
                    "sources": sources,
                    "mode": "gemini-rag"
                }

            except Exception as exc:

                status_code = (
                    getattr(exc, "code", None)
                    or getattr(exc, "status_code", None)
                )

                error_message = str(exc)

                temporary_errors = [429, 500, 502, 503, 504]

                if status_code in temporary_errors and attempt < max_attempts - 1:

                    wait_time = 2 ** (attempt + 1)

                    logger.warning(
                        "Gemini temporarily unavailable. Retrying in %s seconds.",
                        wait_time
                    )

                    time.sleep(wait_time)

                    continue

                raise

    except Exception as exc:

        logger.exception("Gemini AI service error")

        status_code = (
            getattr(exc, "code", None)
            or getattr(exc, "status_code", None)
        )

        if status_code == 503:
            message = (
                "Gemini is currently experiencing high demand. "
                "Please wait a moment and try again."
            )

        elif status_code == 429:
            message = (
                "Gemini API usage limit reached. "
                "Please try again later."
            )

        elif status_code in [500, 502, 504]:
            message = (
                "Gemini is temporarily unavailable. "
                "Please try again shortly."
            )

        else:
            message = (
                "Something went wrong while connecting to the AI service. "
                "Please try again."
            )

        return {
            "answer": message,
            "sources": sources,
            "mode": "error"
        }