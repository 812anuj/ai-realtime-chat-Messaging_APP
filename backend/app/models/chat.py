from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database.connection import Base


class Chat(Base):

    __tablename__ = "chats"

    # Unique chat ID
    id = Column(Integer, primary_key=True, index=True)

    # Group name (NULL for private chats)
    name = Column(String(100), nullable=True)

    # private or group
    chat_type = Column(String(20), nullable=False)

    created_by_id = Column(
    Integer,
    ForeignKey("users.id"),
    nullable=True
    )

    # Chat creation time
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    # Users participating in this chat
    participants = relationship(
        "ChatParticipant",
        back_populates="chat"
    )

    # Messages belonging to this chat
    messages = relationship(
        "Message",
        back_populates="chat"
    )