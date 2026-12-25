import asyncio

from app.services.ai_service import generate_ai_response


async def main():

    print("Connecting to Groq...")

    try:
        answer = await generate_ai_response(
            "Explain Python in 3 simple sentences."
        )

        print("\nGroq response:")
        print(answer)

        print("\nGroq connection successful!")

    except Exception as e:
        print("\nGroq connection failed:")
        print(type(e).__name__, str(e))


if __name__ == "__main__":
    asyncio.run(main())