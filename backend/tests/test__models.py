from sqlalchemy.orm import configure_mappers

# Import all models
from app.models import User, Chat, ChatParticipant, Message

try:
    # Check all SQLAlchemy relationships
    configure_mappers()

    print("All models imported successfully!")
    print("All relationships configured successfully!")

except Exception as error:
    print("Model configuration failed!")
    print(error)