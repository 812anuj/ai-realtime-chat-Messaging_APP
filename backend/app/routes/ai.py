from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.ai_conversation import AIConversation
from app.models.ai_message import AIMessage

from app.schemas.ai import (
    AIConversationCreate,
    AIConversationResponse,
    AIMessageCreate,
    AIMessageResponse
)

from app.services.ai_service import (
    generate_ai_response,
    AIRateLimitError,
    AIConnectionError,
    AIServiceError
)


router = APIRouter(
    prefix="/ai",
    tags=["AI Chatbot"]
)


# -----------------------------------------
# 1. CREATE AI CONVERSATION
# -----------------------------------------

@router.post(
    "/conversations",
    response_model=AIConversationResponse,
    status_code=status.HTTP_201_CREATED
)
def create_conversation(
    data: AIConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    conversation = AIConversation(
        user_id=current_user.id,
        title=data.title
    )

    db.add(conversation)
    db.commit()
    db.refresh(conversation)

    return conversation


# -----------------------------------------
# 2. GET ALL USER CONVERSATIONS
# -----------------------------------------

@router.get(
    "/conversations",
    response_model=list[AIConversationResponse]
)
def get_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    conversations = (
        db.query(AIConversation)
        .filter(AIConversation.user_id == current_user.id)
        .order_by(AIConversation.created_at.desc())
        .all()
    )

    return conversations


# -----------------------------------------
# 3. SEND MESSAGE TO AI
# -----------------------------------------

@router.post(
    "/conversations/{conversation_id}/messages",
    response_model=list[AIMessageResponse]
)
async def send_ai_message(
    conversation_id: int,
    data: AIMessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # STEP 1: Find conversation and verify ownership

    conversation = (
        db.query(AIConversation)
        .filter(
            AIConversation.id == conversation_id,
            AIConversation.user_id == current_user.id
        )
        .first()
    )

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="AI conversation not found"
        )

    # STEP 2: Clean the user's message

    user_content = data.content.strip()

    if not user_content:
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty"
        )

    # STEP 3: Get previous conversation messages

    previous_messages = (
        db.query(AIMessage)
        .filter(AIMessage.conversation_id == conversation_id)
        .order_by(AIMessage.created_at.asc(), AIMessage.id.asc())
        .all()
    )

    # STEP 4: Prepare conversation history for Groq

    
    messages = [
        {
            "role": "system",
            "content": """
    You are a helpful, intelligent, and friendly AI assistant.

    Your goal is to provide accurate, useful, and easy-to-understand answers.

    Follow these instructions:

    1. Understand the user's question before answering.

    2. Use simple and beginner-friendly language.
    Avoid unnecessary technical jargon.

    3. When explaining programming or technical topics:
    - Explain concepts step by step.
    - Provide simple examples.
    - Include code examples when useful.
    - Explain important lines of code.

    4. Structure answers using:
    - Headings when needed.
    - Bullet points for lists.
    - Numbered steps for procedures.
    - Code blocks for programming examples.

    5. Keep answers concise for simple questions.
    Give detailed explanations when the user asks for them.

    6. If a question is unclear, ask the user for clarification.

    7. Never invent facts, code behavior, or information.
    If you are unsure, clearly say so.

    8. Maintain context from previous messages in the conversation.

    9. Be polite, patient, professional, and encouraging.

    10. Answer the user's actual question.
        Do not add unrelated information.
    """
        }
    ]


    for message in previous_messages:
        messages.append({
            "role": message.role,
            "content": message.content
        })

    messages.append({
        "role": "user",
        "content": user_content
    })

    # STEP 5: Generate title from the first message

    if not conversation.title:
        conversation.title = user_content[:50].strip()

    user_message = AIMessage(
        conversation_id=conversation_id,
        role="user",
        content=user_content
    )

    db.add(user_message)
    db.commit()
    db.refresh(user_message)

    # STEP 6: Ask Groq for an answer

    try:

        ai_content = await generate_ai_response(messages)

    except AIRateLimitError:

        raise HTTPException(
            status_code=429,
            detail="AI request limit reached. Please try again later."
        )

    except AIConnectionError:

        raise HTTPException(
            status_code=503,
            detail="AI service is temporarily unavailable."
        )

    except AIServiceError:

        raise HTTPException(
            status_code=502,
            detail="AI service failed to generate a response."
        )   

    # STEP 7: Save AI response

    ai_message = AIMessage(
        conversation_id=conversation_id,
        role="assistant",
        content=ai_content
    )

    db.add(ai_message)
    db.commit()
    db.refresh(ai_message)

    # STEP 8: Return both messages

    return [user_message, ai_message]


# -----------------------------------------
# 4. GET CONVERSATION MESSAGE HISTORY
# -----------------------------------------
@router.get("/conversations/{conversation_id}/messages")
def get_ai_messages(
    conversation_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # STEP 1: Check conversation ownership
    conversation = (
        db.query(AIConversation)
        .filter(
            AIConversation.id == conversation_id,
            AIConversation.user_id == current_user.id
        )
        .first()
    )

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="AI conversation not found"
        )

    # STEP 2: Fetch messages with pagination
    messages = (
        db.query(AIMessage)
        .filter(AIMessage.conversation_id == conversation_id)
        .order_by(
            AIMessage.created_at.asc(),
            AIMessage.id.asc()
        )
        .offset(skip)
        .limit(limit)
        .all()
    )

    return messages


# -----------------------------------------
# 5. DELETE AI CONVERSATION
# -----------------------------------------

@router.delete(
    "/conversations/{conversation_id}"
)
def delete_ai_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    conversation = (
        db.query(AIConversation)
        .filter(
            AIConversation.id == conversation_id,
            AIConversation.user_id == current_user.id
        )
        .first()
    )

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="AI conversation not found"
        )

    db.delete(conversation)
    db.commit()

    return {
        "message": "AI conversation deleted successfully"
    }