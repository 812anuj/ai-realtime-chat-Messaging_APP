from sqlalchemy import Column, Integer, ForeignKey, DateTime
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database.connection import Base


class ChatParticipant(Base):

    __tablename__ = "chat_participants"

    # Unique participant record ID
    id = Column(Integer, primary_key=True, index=True)

    # Reference to chats.id
    chat_id = Column(
        Integer,
        ForeignKey("chats.id"),
        nullable=False
    )

    # Reference to users.id
    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    # When the user joined the chat
    joined_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    # The chat associated with this participant
    chat = relationship(
        "Chat",
        back_populates="participants"
    )

    # The user associated with this participant
    user = relationship(
        "User",
        back_populates="chat_participations"
    )