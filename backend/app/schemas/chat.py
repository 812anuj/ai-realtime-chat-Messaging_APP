from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict


# Data required to create a private chat
class PrivateChatCreate(BaseModel):
    user_id: int = Field(gt=0)

# Data required to create a group chat
class GroupChatCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    participant_ids: list[int] = Field(min_length=2)


class GroupParticipantAdd(BaseModel):
    user_id: int = Field(gt=0)


# Data returned after creating or finding a private chat
class ChatResponse(BaseModel):
    id: int
    chat_type: str
    name: str | None
    created_at: datetime
    participant_ids: list[int]

# Data returned for each message
class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    chat_id: int
    sender_id: int
    sender_username: str
    content: str
    is_edited: bool
    created_at: datetime

class MessageUpdate(BaseModel):
    content: str = Field(
        min_length=1,
        max_length=5000
    )

# Data required when sending a message
class MessageCreate(BaseModel):
    content: str = Field(
        min_length=1,
        max_length=5000
    )


class GroupMemberResponse(BaseModel):
    id: int
    username: str
    email: str
    is_online: bool


class GroupDetailsResponse(BaseModel):
    id: int
    chat_type: str
    name: str | None
    created_by_id: int | None
    created_at: datetime
    members: list[GroupMemberResponse]

class GroupNameUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
