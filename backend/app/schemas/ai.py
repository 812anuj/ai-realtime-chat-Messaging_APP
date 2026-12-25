
from datetime import datetime

from pydantic import BaseModel, Field, field_validator


# 1. Create conversation request
class AIConversationCreate(BaseModel):

    title: str | None = Field(
        default=None,
        max_length=200
    )

    @field_validator("title")
    @classmethod
    def validate_title(cls, value):

        if value is None:
            return None

        value = value.strip()

        if not value:
            return None

        return value


# 2. Send AI message request
class AIMessageCreate(BaseModel):

    content: str = Field(
        min_length=1,
        max_length=10000
    )

    @field_validator("content")
    @classmethod
    def validate_content(cls, value):

        value = value.strip()

        if not value:
            raise ValueError("Message cannot contain only spaces.")

        return value


# 3. AI message response
class AIMessageResponse(BaseModel):

    id: int
    conversation_id: int
    role: str
    content: str
    created_at: datetime

    model_config = {
        "from_attributes": True
    }


# 4. AI conversation response
class AIConversationResponse(BaseModel):

    id: int
    user_id: int
    title: str | None
    created_at: datetime

    model_config = {
        "from_attributes": True
    }
