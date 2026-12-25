from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text
from sqlalchemy.sql import func
from app.database.connection import Base
from sqlalchemy.orm import relationship

class User(Base):

    # PostgreSQL table name
    __tablename__ = "users"

    # Unique user ID
    id = Column(Integer, primary_key=True, index=True)

    # User's username
    username = Column(String(50), unique=True, nullable=False)

    # User's email
    email = Column(String(100), unique=True, nullable=False)

    # Hashed password (never store plain passwords)
    hashed_password = Column(String(255), nullable=False)

    # User online/offline status
    is_online = Column(Boolean, default=False)

    # Account creation time
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Chats in which this user participates
    chat_participations = relationship(
        "ChatParticipant",
        back_populates="user"
    )

    # Messages sent by this user
    messages = relationship(
        "Message",
        back_populates="sender"
    )

    message_reads = relationship(
        "MessageRead",
        back_populates="user",
        cascade="all, delete-orphan"
    )

    # User profile information
    full_name = Column(String(100), nullable=True)

    bio = Column(Text, nullable=True)

    avatar_url = Column(String(500), nullable=True)







