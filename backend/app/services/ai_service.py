
import os
import logging

from dotenv import load_dotenv
from groq import (
    AsyncGroq,
    RateLimitError,
    APIConnectionError,
    APITimeoutError,
    APIStatusError
)


# Load environment variables
load_dotenv()

# Logger for recording errors on the backend
logger = logging.getLogger(__name__)


# Groq configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

GROQ_MODEL = os.getenv(
    "GROQ_MODEL",
    "openai/gpt-oss-20b"
)


# Create Groq client
client = (
    AsyncGroq(api_key=GROQ_API_KEY)
    if GROQ_API_KEY
    else None
)


# Custom errors
class AIServiceError(Exception):
    pass


class AIRateLimitError(AIServiceError):
    pass


class AIConnectionError(AIServiceError):
    pass


# Generate AI response
async def generate_ai_response(messages: list[dict]) -> str:

    # Check API key
    if client is None:
        raise AIServiceError(
            "GROQ_API_KEY is missing."
        )

    try:

        response = await client.chat.completions.create(
            model=GROQ_MODEL,
            messages=messages,
            temperature=0.7,
            max_tokens=2024
        )

        answer = response.choices[0].message.content

        if not answer:
            raise AIServiceError(
                "Groq returned an empty response."
            )

        return answer.strip()

    except RateLimitError as e:

        logger.warning("Groq rate limit reached.")

        raise AIRateLimitError(
            "AI service rate limit reached."
        ) from e

    except (APIConnectionError, APITimeoutError) as e:

        logger.exception("Groq connection or timeout error.")

        raise AIConnectionError(
            "Could not connect to the AI service."
        ) from e

    except APIStatusError as e:

        logger.exception("Groq API returned an error.")

        raise AIServiceError(
            "Groq API request failed."
        ) from e

    except AIServiceError:
        raise

    except Exception as e:

        logger.exception("Unexpected AI service error.")

        raise AIServiceError(
            "An unexpected AI service error occurred."
        ) from e
