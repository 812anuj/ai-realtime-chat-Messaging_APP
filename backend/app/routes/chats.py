from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, aliased
from sqlalchemy import func

from app.services.connection_manager import manager
import jwt
import json
from fastapi import WebSocket, WebSocketDisconnect

from app.database.connection import SessionLocal
from app.core.security import SECRET_KEY, ALGORITHM
from app.services.connection_manager import manager

from app.database.connection import get_db
from app.models.user import User
from app.models.chat import Chat
from app.models.chat_participant import ChatParticipant
from app.models.message import Message
from app.models.message_read import MessageRead

from app.schemas.chat import (
    PrivateChatCreate,
    ChatResponse,
    MessageResponse,
    MessageCreate,
    GroupChatCreate,
    GroupParticipantAdd,
    GroupDetailsResponse,
    GroupNameUpdate,
    MessageUpdate,
)
from app.core.dependencies import get_current_user


router = APIRouter(
    prefix="/chats",
    tags=["Chats"]
)



#------------------------------------------------------------------------
# GROUP CHAT
#------------------------------------------------------------------------

@router.post(
    "/group",
    response_model=ChatResponse,
    status_code=status.HTTP_201_CREATED
)
def create_group_chat(
    chat_data: GroupChatCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Get the participant IDs from the request
    participant_ids = chat_data.participant_ids

    # STEP 2: Check for duplicate user IDs
    if len(participant_ids) != len(set(participant_ids)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Duplicate participant IDs are not allowed"
        )

    # A user should not be added twice, including the logged-in user
    if current_user.id in participant_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You are already included in the group"
        )

    # Prevent a group name containing only spaces
    group_name = chat_data.name.strip()

    if not group_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Group name cannot be empty"
        )

    # STEP 3: Check that all participant IDs are positive
    if any(user_id <= 0 for user_id in participant_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Participant IDs must be positive"
        )

    # STEP 4: Check whether all requested users exist
    users = db.query(User).filter(
        User.id.in_(participant_ids)
    ).all()

    if len(users) != len(participant_ids):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="One or more participants were not found"
        )

    # STEP 5: Create the group chat
    new_chat = Chat(
    name=group_name,
    chat_type="group",
    created_by_id=current_user.id
)

    # STEP 6: Add the chat to the database session
    db.add(new_chat)

    # STEP 7: Generate the chat ID without committing yet
    db.flush()

    # STEP 8: Include the logged-in user
    all_participant_ids = [
        current_user.id,
        *participant_ids
    ]

    # STEP 9: Create participant records
    participants = [
        ChatParticipant(
            chat_id=new_chat.id,
            user_id=user_id
        )
        for user_id in all_participant_ids
    ]

    # STEP 10: Add all participants
    db.add_all(participants)

    # STEP 11: Save everything in PostgreSQL
    db.commit()

    # STEP 12: Refresh the chat object
    db.refresh(new_chat)

    # STEP 13: Return the group details
    return {
        "id": new_chat.id,
        "chat_type": new_chat.chat_type,
        "name": new_chat.name,
        "created_at": new_chat.created_at,
        "participant_ids": all_participant_ids
    }

# ------------------------------------------------------------------------
# GROUP DETAILS
# ------------------------------------------------------------------------

@router.get(
    "/{chat_id}/details",
    response_model=GroupDetailsResponse
)
def get_group_details(
    chat_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Find the group
    chat = db.query(Chat).filter(
        Chat.id == chat_id
    ).first()

    if chat is None:
        raise HTTPException(
            status_code=404,
            detail="Group not found"
        )

    # STEP 2: Check whether it is a group chat
    if chat.chat_type != "group":
        raise HTTPException(
            status_code=400,
            detail="This chat is not a group"
        )

    # STEP 3: Check whether the logged-in user is a member
    current_participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == current_user.id
    ).first()

    if current_participant is None:
        raise HTTPException(
            status_code=403,
            detail="You are not a member of this group"
        )

    # STEP 4: Get all group participants
    participants = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id
    ).all()

    # STEP 5: Get user information for every participant
    members = []

    for participant in participants:
        user = db.query(User).filter(
            User.id == participant.user_id
        ).first()

        if user is not None:
            members.append({
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "is_online": user.is_online
            })

    # STEP 6: Return group details
    return {
        "id": chat.id,
        "chat_type": chat.chat_type,
        "name": chat.name,
        "created_by_id": chat.created_by_id,
        "created_at": chat.created_at,
        "members": members
    }

#------------------------------------------------------------------------ 
# GroupNameUpdate
#------------------------------------------------------------------------
@router.patch("/{chat_id}/name")
def update_group_name(
    chat_id: int,
    group_data: GroupNameUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Find the group
    chat = db.query(Chat).filter(
        Chat.id == chat_id
    ).first()

    if chat is None:
        raise HTTPException(
            status_code=404,
            detail="Group not found"
        )

    # STEP 2: Check whether it is a group chat
    if chat.chat_type != "group":
        raise HTTPException(
            status_code=400,
            detail="This chat is not a group"
        )

    # STEP 3: Check whether the current user is a member
    current_participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == current_user.id
    ).first()

    if current_participant is None:
        raise HTTPException(
            status_code=403,
            detail="You are not a member of this group"
        )

    # STEP 4: Check whether the current user is the creator
    if chat.created_by_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="Only the group creator can update the group name"
        )

    # STEP 5: Validate the new group name
    new_name = group_data.name.strip()

    if not new_name:
        raise HTTPException(
            status_code=400,
            detail="Group name cannot be empty"
        )

    # STEP 6: Update the group name
    chat.name = new_name

    # STEP 7: Save the change in PostgreSQL
    db.commit()
    db.refresh(chat)

    # STEP 8: Return the updated group information
    return {
        "message": "Group name updated successfully",
        "chat_id": chat.id,
        "new_name": chat.name
    }

# ------------------------------------------------------------------------
# Delete Group
# ------------------------------------------------------------------------
@router.delete("/{chat_id}")
def delete_group(
    chat_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Find the group
    chat = db.query(Chat).filter(
        Chat.id == chat_id
    ).first()

    if chat is None:
        raise HTTPException(
            status_code=404,
            detail="Group not found"
        )

    # STEP 2: Check whether it is a group chat
    if chat.chat_type != "group":
        raise HTTPException(
            status_code=400,
            detail="This chat is not a group"
        )

    # STEP 3: Check whether the current user is the creator
    if chat.created_by_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="Only the group creator can delete this group"
        )

    # STEP 4: Store group information before deletion
    group_name = chat.name

    # STEP 5: Delete all messages belonging to this group
    db.query(Message).filter(
        Message.chat_id == chat_id
    ).delete(synchronize_session=False)

    # STEP 6: Delete all group participants
    db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id
    ).delete(synchronize_session=False)

    # STEP 7: Delete the group itself
    db.delete(chat)

    # STEP 8: Save all deletions in PostgreSQL
    db.commit()

    # STEP 9: Return confirmation
    return {
        "message": "Group deleted successfully",
        "chat_id": chat_id,
        "group_name": group_name
    }

# ------------------------------------------------------------------------
# ADD A MEMBER TO AN EXISTING GROUP
# ------------------------------------------------------------------------
@router.post("/{chat_id}/participants")
def add_group_participant(
    chat_id: int,
    participant_data: GroupParticipantAdd,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Find the chat
    chat = db.query(Chat).filter(
        Chat.id == chat_id
    ).first()

    if chat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat not found"
        )

    # STEP 2: Make sure this is a group chat
    if chat.chat_type != "group":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Members can only be added to group chats"
        )

    # STEP 3: Check whether the logged-in user is a member
    current_participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == current_user.id
    ).first()

    if current_participant is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this group"
        )

    # STEP 4: Check whether the logged-in user is the creator
    if chat.created_by_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the group creator can add members"
        )

    # STEP 5: Get the new user's ID
    new_user_id = participant_data.user_id

    # STEP 6: Check whether the new user exists
    new_user = db.query(User).filter(
        User.id == new_user_id
    ).first()

    if new_user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    # STEP 7: Check whether the user is already in the group
    existing_participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == new_user_id
    ).first()

    if existing_participant is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is already a member of this group"
        )

    # STEP 8: Create the new participant record
    new_participant = ChatParticipant(
        chat_id=chat_id,
        user_id=new_user_id
    )

    # STEP 9: Add the participant to the database session
    db.add(new_participant)

    # STEP 10: Save the participant in PostgreSQL
    db.commit()

    return {
        "message": "User added to group successfully",
        "chat_id": chat_id,
        "user_id": new_user_id
    }

# ------------------------------------------------------------------------
# REMOVE A MEMBER FROM AN EXISTING GROUP
# ------------------------------------------------------------------------
@router.delete("/{chat_id}/participants/{user_id}")
def remove_group_participant(
    chat_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Find the chat
    chat = db.query(Chat).filter(
        Chat.id == chat_id
    ).first()

    if chat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat not found"
        )

    # STEP 2: Make sure this is a group chat
    if chat.chat_type != "group":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Members can only be removed from group chats"
        )

    # STEP 3: Check whether the logged-in user is a member
    current_participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == current_user.id
    ).first()

    if current_participant is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this group"
        )

    # STEP 4: Check whether the logged-in user is the creator
    if chat.created_by_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the group creator can remove members"
        )

    # STEP 5: Prevent the creator from removing themselves
    if user_id == chat.created_by_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The group creator cannot be removed"
        )

    # STEP 6: Find the target participant
    participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == user_id
    ).first()

    if participant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User is not a member of this group"
        )

    # STEP 7: Delete the membership record
    db.delete(participant)

    # STEP 8: Save the deletion in PostgreSQL
    db.commit()

    return {
        "message": "User removed from group successfully",
        "chat_id": chat_id,
        "user_id": user_id
    }
    

# CREATE OR FIND PRIVATE CHAT
@router.post(
    "/private",
    response_model=ChatResponse,
    status_code=status.HTTP_200_OK
)
def create_private_chat(
    chat_data: PrivateChatCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Get the other user's ID
    other_user_id = chat_data.user_id

    # Prevent a user from chatting with themselves
    if other_user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot create a private chat with yourself"
        )

    # Check whether the other user exists
    other_user = db.query(User).filter(
        User.id == other_user_id
    ).first()

    if other_user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    # Create aliases for the participant table
    current_participant = aliased(ChatParticipant)
    other_participant = aliased(ChatParticipant)

    # Check whether a private chat already exists
    existing_chat = db.query(Chat).join(
        current_participant,
        Chat.id == current_participant.chat_id
    ).join(
        other_participant,
        Chat.id == other_participant.chat_id
    ).filter(
        Chat.chat_type == "private",
        current_participant.user_id == current_user.id,
        other_participant.user_id == other_user_id
    ).first()

    # If the chat exists, return it
    if existing_chat is not None:

        participant_ids = [
            participant.user_id
            for participant in existing_chat.participants
        ]

        return {
            "id": existing_chat.id,
            "chat_type": existing_chat.chat_type,
            "name": existing_chat.name,
            "created_at": existing_chat.created_at,
            "participant_ids": participant_ids
        }

    # Create a new private chat
    new_chat = Chat(
        chat_type="private",
        name=None
    )

    db.add(new_chat)

    # Save the chat first to generate its ID
    db.flush()

    # Add the logged-in user as a participant
    first_participant = ChatParticipant(
        chat_id=new_chat.id,
        user_id=current_user.id
    )

    # Add the other user as a participant
    second_participant = ChatParticipant(
        chat_id=new_chat.id,
        user_id=other_user_id
    )

    db.add_all([
        first_participant,
        second_participant
    ])

    # Save everything in PostgreSQL
    db.commit()

    # Refresh the chat object
    db.refresh(new_chat)

    # Prepare participant IDs
    participant_ids = [
        current_user.id,
        other_user_id
    ]

    # Return the created chat
    return {
        "id": new_chat.id,
        "chat_type": new_chat.chat_type,
        "name": new_chat.name,
        "created_at": new_chat.created_at,
        "participant_ids": participant_ids
    }

#------------------------------------------------------------------------
# DELETE MESSAGE
#------------------------------------------------------------------------

@router.delete("/{chat_id}/messages/{message_id}")
async def delete_message(
    chat_id: int,
    message_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Check whether the chat exists
    chat = db.query(Chat).filter(
        Chat.id == chat_id
    ).first()

    if chat is None:
        raise HTTPException(
            status_code=404,
            detail="Chat not found"
        )

    # 2. Check whether the current user belongs to this chat
    participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == current_user.id
    ).first()

    if participant is None:
        raise HTTPException(
            status_code=403,
            detail="You are not a participant of this chat"
        )

    # 3. Find the message
    message = db.query(Message).filter(
        Message.id == message_id,
        Message.chat_id == chat_id
    ).first()

    if message is None:
        raise HTTPException(
            status_code=404,
            detail="Message not found"
        )

    # 4. Only the sender can delete their own message
    if message.sender_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only delete your own messages"
        )

    # 5. Delete the message from PostgreSQL
    db.delete(message)
    db.commit()

    # 6. Notify all connected users
    await manager.broadcast(
        chat_id,
        {
            "event": "message_deleted",
            "chat_id": chat_id,
            "message_id": message_id,
            "deleted_by": current_user.id
        }
    )

    return {
        "message": "Message deleted successfully",
        "chat_id": chat_id,
        "message_id": message_id
    }

#------------------------------------------------------------------------
# GET ALL CHATS OF THE LOGGED-IN USER
#------------------------------------------------------------------------
@router.get(
    "/",
    response_model=list[ChatResponse]
)
def get_my_chats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Find all chats where the logged-in user is a participant
    chats = db.query(Chat).join(
        ChatParticipant,
        Chat.id == ChatParticipant.chat_id
    ).filter(
        ChatParticipant.user_id == current_user.id
    ).order_by(
        Chat.created_at.desc()
    ).all()

    # Prepare the response for every chat
    result = []

    for chat in chats:

        # Get the IDs of everyone participating in this chat
        participant_ids = [
            participant.user_id
            for participant in chat.participants
        ]

        # Add this chat's information to the result
        result.append({
            "id": chat.id,
            "chat_type": chat.chat_type,
            "name": chat.name,
            "created_at": chat.created_at,
            "participant_ids": participant_ids
        })

    return result

#------------------------------------------------------------------------
# EDIT MESSAGE
#------------------------------------------------------------------------
@router.patch("/{chat_id}/messages/{message_id}")
async def edit_message(
    chat_id: int,
    message_id: int,
    message_data: MessageUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Check whether the chat exists
    chat = db.query(Chat).filter(
        Chat.id == chat_id
    ).first()

    if chat is None:
        raise HTTPException(
            status_code=404,
            detail="Chat not found"
        )

    # 2. Check whether the current user belongs to this chat
    participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == current_user.id
    ).first()

    if participant is None:
        raise HTTPException(
            status_code=403,
            detail="You are not a participant of this chat"
        )

    # 3. Find the message inside this chat
    message = db.query(Message).filter(
        Message.id == message_id,
        Message.chat_id == chat_id
    ).first()

    if message is None:
        raise HTTPException(
            status_code=404,
            detail="Message not found"
        )

    # 4. Only the sender can edit their own message
    if message.sender_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only edit your own messages"
        )

    # 5. Validate the new content
    new_content = message_data.content.strip()

    if not new_content:
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty"
        )

    # 6. Update the message
    message.content = new_content
    message.is_edited = True

    db.commit()
    db.refresh(message)

    # 7. Broadcast the edit to connected WebSocket clients
    await manager.broadcast(
        chat_id,
        {
            "event": "message_edited",
            "chat_id": chat_id,
            "message_id": message.id,
            "sender_id": message.sender_id,
            "sender_username": current_user.username,
            "content": message.content,
            "is_edited": message.is_edited,
            "created_at": message.created_at.isoformat()
        }
    )

    # 8. Return the updated message to the API caller
    return {
        "id": message.id,
        "chat_id": message.chat_id,
        "sender_id": message.sender_id,
        "sender_username": current_user.username,
        "content": message.content,
        "is_edited": message.is_edited,
        "created_at": message.created_at
    }#------------------------------------------------------------------------
# GET ALL MESSAGES FROM A PARTICULAR CHAT
#------------------------------------------------------------------------
@router.get(
    "/{chat_id}/messages",
    response_model=list[MessageResponse]
)
def get_chat_messages(
    chat_id: int,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Check whether the chat exists
    chat = db.query(Chat).filter(
        Chat.id == chat_id
    ).first()

    if chat is None:
        raise HTTPException(
            status_code=404,
            detail="Chat not found"
        )

    # STEP 2: Check whether the current user belongs to this chat
    participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == current_user.id
    ).first()

    if participant is None:
        raise HTTPException(
            status_code=403,
            detail="You are not a participant in this chat"
        )

    # STEP 3: Retrieve a limited number of messages
    messages = db.query(
        Message,
        User.username
    ).join(
        User,
        Message.sender_id == User.id
    ).filter(
        Message.chat_id == chat_id
    ).order_by(
        Message.created_at.desc(),
        Message.id.desc()
    ).offset(
        offset
    ).limit(
        limit
    ).all()

    # STEP 4: Reverse messages to show oldest first within this page
    messages.reverse()

    # STEP 5: Prepare the response
    result = []

    for message, username in messages:
       result.append({
        "id": message.id,
        "chat_id": message.chat_id,
        "sender_id": message.sender_id,
        "sender_username": username,
        "content": message.content,
        "is_edited": message.is_edited,
        "created_at": message.created_at
    })

    return result
# ------------------------------------------------------------------------
# SEND AND SAVE A MESSAGE
# ------------------------------------------------------------------------
@router.post(
    "/{chat_id}/messages",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED
)
async def send_message(
    chat_id: int,
    message_data: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # STEP 1: Check whether the chat exists
    chat = db.query(Chat).filter(
        Chat.id == chat_id
    ).first()

    if chat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat not found"
        )

    # STEP 2: Check whether the logged-in user belongs to this chat
    participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == current_user.id
    ).first()

    if participant is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a participant in this chat"
        )
    
    # STEP 3: Check whether the message contains actual text
    content = message_data.content.strip()

    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message content is empty"
        )

    # STEP 4: Create a new message
    new_message = Message(
        chat_id=chat_id,
        sender_id=current_user.id,
        content=content
    )

    # STEP 5: Add the message to the database session
    db.add(new_message)

    # STEP 6: Save the message in PostgreSQL
    db.commit()

    # STEP 7: Get the saved message details
    db.refresh(new_message)

    # STEP 9: Broadcast the message to connected users
    await manager.broadcast(
        chat_id,
        {
            "id": new_message.id,
            "chat_id": new_message.chat_id,
            "sender_id": new_message.sender_id,
            "sender_username": current_user.username,
            "content": new_message.content,
            "is_edited": new_message.is_edited,
            "created_at": new_message.created_at.isoformat()
        }
    )

    # STEP 8: Return the saved message
    return {
    "id": new_message.id,
    "chat_id": new_message.chat_id,
    "sender_id": new_message.sender_id,
    "sender_username": current_user.username,
    "content": new_message.content,
    "is_edited": new_message.is_edited,
    "created_at": new_message.created_at
}

# ------------------------------------------------------------------------
# REAL-TIME CHAT WEBSOCKET
# ------------------------------------------------------------------------


@router.websocket("/ws/{chat_id}")
async def chat_websocket(
    websocket: WebSocket,
    chat_id: int,
    token: str
):
    # STEP 1: Create database session
    db = SessionLocal()

    connected = False
    current_user = None
    user_id = None

    try:
        # STEP 2: Verify JWT token
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        # STEP 3: Get user ID
        user_id = int(payload.get("sub"))

        # STEP 4: Find user in database
        current_user = db.query(User).filter(
            User.id == user_id
        ).first()

        if current_user is None:
            await websocket.close(code=1008)
            return

        # STEP 5: Check chat membership
        participant = db.query(ChatParticipant).filter(
            ChatParticipant.chat_id == chat_id,
            ChatParticipant.user_id == current_user.id
        ).first()

        if participant is None:
            await websocket.close(code=1008)
            return

        # STEP 6: Connect user
        await manager.connect(
            websocket,
            chat_id,
            user_id
        )

        connected = True

        # STEP 7: Mark user online
        current_user.is_online = True
        db.commit()

        # STEP 8: Send existing online users' status to the newly connected user
        participants = db.query(ChatParticipant).filter(
            ChatParticipant.chat_id == chat_id
        ).all()

        for participant in participants:
            other_user = db.query(User).filter(
                User.id == participant.user_id
            ).first()

            if other_user and other_user.id != current_user.id:
                await websocket.send_json({
                    "event": "user_status",
                    "user_id": other_user.id,
                    "username": other_user.username,
                    "is_online": other_user.is_online
                })

        # Notify other users about the newly connected user
        await manager.broadcast(
            chat_id,
            {
                "event": "user_status",
                "user_id": current_user.id,
                "username": current_user.username,
                "is_online": True
            },
            exclude=websocket
        )

        print(
            f"{current_user.username} connected to chat {chat_id}"
        )

        # STEP 8: Receive WebSocket events
        while True:

            raw_data = await websocket.receive_text()

            try:
                data = json.loads(raw_data)
            except json.JSONDecodeError:
                continue

            event = data.get("event")

            # Typing started
            if event == "typing_start":

                await manager.broadcast(
                    chat_id,
                    {
                        "event": "typing",
                        "chat_id": chat_id,
                        "user_id": current_user.id,
                        "username": current_user.username,
                        "is_typing": True
                    },
                    exclude=websocket
                )

            # Typing stopped
            elif event == "typing_stop":

                await manager.broadcast(
                    chat_id,
                    {
                        "event": "typing",
                        "chat_id": chat_id,
                        "user_id": current_user.id,
                        "username": current_user.username,
                        "is_typing": False
                    },
                    exclude=websocket
                )

    except (jwt.InvalidTokenError, ValueError, TypeError):
        await websocket.close(code=1008)

    except WebSocketDisconnect:
        print(
            f"User disconnected from chat {chat_id}"
        )

    finally:

        # STEP 9: Remove WebSocket connection
        if connected and user_id is not None:

            is_fully_disconnected = manager.disconnect(
                websocket,
                chat_id,
                user_id
            )

            # STEP 10: Mark offline only if no connections remain
            if is_fully_disconnected:

                user = db.query(User).filter(
                    User.id == user_id
                ).first()

                if user:
                    user.is_online = False
                    db.commit()

                    await manager.broadcast(
                        chat_id,
                        {
                            "event": "user_status",
                            "user_id": user.id,
                            "username": user.username,
                            "is_online": False
                        }
                    )

        # STEP 11: Close database session
        db.close()

# ------------------------------------------------------------------------
# MARK MESSAGES AS READ
# ------------------------------------------------------------------------
@router.post("/{chat_id}/messages/{message_id}/read")
async def mark_message_as_read(
    chat_id: int,
    message_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Check whether the chat exists
    chat = db.query(Chat).filter(
        Chat.id == chat_id
    ).first()

    if chat is None:
        raise HTTPException(
            status_code=404,
            detail="Chat not found"
        )

    # STEP 2: Check whether current user belongs to chat
    participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == current_user.id
    ).first()

    if participant is None:
        raise HTTPException(
            status_code=403,
            detail="You are not a participant of this chat"
        )

    # STEP 3: Find the message
    message = db.query(Message).filter(
        Message.id == message_id,
        Message.chat_id == chat_id
    ).first()

    if message is None:
        raise HTTPException(
            status_code=404,
            detail="Message not found"
        )

    # STEP 4: Sender does not need to mark their own message as read
    if message.sender_id == current_user.id:
        return {
            "message": "You cannot mark your own message as read"
        }

    # STEP 5: Check whether read receipt already exists
    existing_receipt = db.query(MessageRead).filter(
        MessageRead.message_id == message_id,
        MessageRead.user_id == current_user.id
    ).first()

    if existing_receipt:
        return {
            "message": "Message already marked as read",
            "message_id": message_id,
            "user_id": current_user.id
        }

    # STEP 6: Create read receipt
    read_receipt = MessageRead(
        message_id=message_id,
        user_id=current_user.id
    )

    db.add(read_receipt)
    db.commit()
    db.refresh(read_receipt)

    # STEP 8: Broadcast read receipt to chat participants
    await manager.broadcast(
        chat_id,
        {
            "event": "message_read",
            "chat_id": chat_id,
            "message_id": message_id,
            "read_by": current_user.id,
            "username": current_user.username,
            "read_at": read_receipt.read_at.isoformat()
        }
    )

    # STEP 7: Return success response
    return {
        "message": "Message marked as read",
        "message_id": message_id,
        "chat_id": chat_id,
        "read_by": current_user.id,
        "read_at": read_receipt.read_at
    }

# ------------------------------------------------------------------------
# retrieve read receipts
# ------------------------------------------------------------------------
@router.get("/{chat_id}/messages/{message_id}/readers")
def get_message_readers(
    chat_id: int,
    message_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Check whether the chat exists
    chat = db.query(Chat).filter(
        Chat.id == chat_id
    ).first()

    if chat is None:
        raise HTTPException(
            status_code=404,
            detail="Chat not found"
        )

    # STEP 2: Check chat membership
    participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == current_user.id
    ).first()

    if participant is None:
        raise HTTPException(
            status_code=403,
            detail="You are not a participant of this chat"
        )

    # STEP 3: Check whether the message exists in this chat
    message = db.query(Message).filter(
        Message.id == message_id,
        Message.chat_id == chat_id
    ).first()

    if message is None:
        raise HTTPException(
            status_code=404,
            detail="Message not found"
        )

    # STEP 4: Get users who read this message
    receipts = db.query(
        MessageRead,
        User.username
    ).join(
        User,
        MessageRead.user_id == User.id
    ).filter(
        MessageRead.message_id == message_id
    ).order_by(
        MessageRead.read_at.asc()
    ).all()

    # STEP 5: Prepare response
    readers = []

    for receipt, username in receipts:
        readers.append({
            "user_id": receipt.user_id,
            "username": username,
            "read_at": receipt.read_at
        })

    return {
        "message_id": message_id,
        "total_readers": len(readers),
        "readers": readers
    }

# ------------------------------------------------------------------------
# unread message counts
# ------------------------------------------------------------------------
@router.get("/{chat_id}/unread-count")
def get_unread_message_count(
    chat_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Check whether chat exists
    chat = db.query(Chat).filter(
        Chat.id == chat_id
    ).first()

    if chat is None:
        raise HTTPException(
            status_code=404,
            detail="Chat not found"
        )

    # STEP 2: Check whether current user belongs to chat
    participant = db.query(ChatParticipant).filter(
        ChatParticipant.chat_id == chat_id,
        ChatParticipant.user_id == current_user.id
    ).first()

    if participant is None:
        raise HTTPException(
            status_code=403,
            detail="You are not a participant of this chat"
        )

    # STEP 3: Find messages that current user has not read
    unread_count = db.query(Message).filter(
        Message.chat_id == chat_id,
        Message.sender_id != current_user.id,
        ~Message.read_receipts.any(
            MessageRead.user_id == current_user.id
        )
    ).count()

    # STEP 4: Return unread count
    return {
        "chat_id": chat_id,
        "unread_count": unread_count
    }

# ------------------------------------------------------------------------
# Unread counts for all chats
# ------------------------------------------------------------------------
@router.get("/unread-counts")
def get_all_unread_counts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Find all chats where the current user is a participant
    unread_data = db.query(
        Chat.id,
        Chat.name,
        Chat.chat_type,
        func.count(Message.id).label("unread_count")
    ).join(
        ChatParticipant,
        ChatParticipant.chat_id == Chat.id
    ).outerjoin(
        Message,
        (Message.chat_id == Chat.id) &
        (Message.sender_id != current_user.id) &
        (~Message.read_receipts.any(
            MessageRead.user_id == current_user.id
        ))
    ).filter(
        ChatParticipant.user_id == current_user.id
    ).group_by(
        Chat.id,
        Chat.name,
        Chat.chat_type
    ).order_by(
        Chat.created_at.desc()
    ).all()

    # STEP 2: Prepare the response
    chats = []

    for chat in unread_data:
        chats.append({
            "chat_id": chat.id,
            "chat_name": chat.name,
            "chat_type": chat.chat_type,
            "unread_count": chat.unread_count
        })

    # STEP 3: Return all chat unread counts
    return {
        "total_chats": len(chats),
        "chats": chats
    }

