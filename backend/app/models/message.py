
from sqlalchemy import (
    Column,
    Integer,
    Text,
    ForeignKey,
    DateTime,
    Boolean,
    text
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database.connection import Base


class Message(Base):
    __tablename__ = "messages"

    # Unique ID for every message
    id = Column(Integer, primary_key=True, index=True)

    # Chat to which this message belongs
    chat_id = Column(
        Integer,
        ForeignKey("chats.id"),
        nullable=False
    )

    # User who sent this message
    sender_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    # Actual message content
    content = Column(Text, nullable=False)

    # Indicates whether the message was edited
    is_edited = Column(
        Boolean,
        default=False,
        server_default=text("false"),
        nullable=False
    )

    # Message creation timestamp
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    # Relationship with Chat model
    chat = relationship(
        "Chat",
        back_populates="messages"
    )

    # Relationship with User model
    sender = relationship(
        "User",
        back_populates="messages"
    )

    # Relationship with MessageRead model
    read_receipts = relationship(
        "MessageRead",
        back_populates="message",
        cascade="all, delete-orphan"
    )
