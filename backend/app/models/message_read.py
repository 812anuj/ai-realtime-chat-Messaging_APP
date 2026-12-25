
from sqlalchemy import (
    Column,
    Integer,
    ForeignKey,
    DateTime,
    UniqueConstraint
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database.connection import Base


class MessageRead(Base):

    __tablename__ = "message_reads"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    message_id = Column(
        Integer,
        ForeignKey("messages.id", ondelete="CASCADE"),
        nullable=False
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    read_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    # Prevent the same user from reading
    # the same message multiple times in the table.
    __table_args__ = (
        UniqueConstraint(
            "message_id",
            "user_id",
            name="unique_message_user_read"
        ),
    )

    # Relationship with Message model
    message = relationship(
        "Message",
        back_populates="read_receipts"
    )

    # Relationship with User model
    user = relationship(
        "User",
        back_populates="message_reads"
    )
