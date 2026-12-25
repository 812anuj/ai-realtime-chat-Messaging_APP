# AI Real-Time Chat — Backend

A real-time messaging and AI chatbot backend built with **FastAPI, PostgreSQL, SQLAlchemy, WebSockets, and Groq**. It provides authentication, private and group messaging, user profiles, message read receipts, and AI-powered conversations.

## Features

- **Authentication:** User registration and login using JWT access tokens.
- **Password Security:** Password hashing and verification using Argon2.
- **User Management:** User listing, profile updates, and avatar uploads.
- **Private Messaging:** Real-time one-to-one conversations.
- **Group Messaging:** Create groups, manage participants, and update group details.
- **WebSockets:** Real-time message delivery and typing/online activity.
- **Message Management:** Edit and delete messages.
- **Read Receipts:** Track message readers and unread message counts.
- **AI Chatbot:** Generate AI responses using Groq.
- **AI Conversation History:** Create, retrieve, and delete AI conversations and messages.
- **Database Migrations:** Manage database schema changes using Alembic.
- **API Documentation:** Interactive Swagger UI and OpenAPI documentation.

## Tech Stack

| Technology | Purpose |
|---|---|
| Python 3.12 | Backend language |
| FastAPI | REST API framework |
| PostgreSQL | Relational database |
| SQLAlchemy | ORM and database operations |
| Alembic | Database migrations |
| Pydantic | Data validation and schemas |
| JWT (PyJWT) | Authentication |
| Argon2 / pwdlib | Password hashing |
| WebSockets | Real-time communication |
| Groq | AI response generation |
| Pillow | Image processing |
| Uvicorn | ASGI server |

## Project Structure

```text
backend/
├── app/
│   ├── core/
│   │   ├── dependencies.py
│   │   └── security.py
│   ├── database/
│   │   └── connection.py
│   ├── models/
│   │   ├── user.py
│   │   ├── chat.py
│   │   ├── chat_participant.py
│   │   ├── message.py
│   │   ├── message_read.py
│   │   ├── ai_conversation.py
│   │   └── ai_message.py
│   ├── routes/
│   │   ├── auth.py
│   │   ├── users.py
│   │   ├── chats.py
│   │   └── ai.py
│   ├── schemas/
│   │   ├── user.py
│   │   ├── chat.py
│   │   └── ai.py
│   ├── services/
│   │   ├── ai_service.py
│   │   └── connection_manager.py
│   └── main.py
├── alembic/
│   └── versions/
├── tests/
├── uploads/
│   └── avatars/
├── .env.example
├── alembic.ini
├── requirements.txt
└── README.md
```

## Getting Started

### 1. Prerequisites

Install the following:

- Python 3.12
- PostgreSQL
- Git
- A Groq API key for AI functionality

### 2. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/ai-realtime-chat.git
cd ai-realtime-chat/backend
```

Replace `YOUR_USERNAME` with your GitHub username.

### 3. Create a Virtual Environment

**Windows PowerShell:**

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**Linux / macOS:**

```bash
python3 -m venv venv
source venv/bin/activate
```

### 4. Install Dependencies

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 5. Configure Environment Variables

Create a `.env` file inside the `backend/` directory.

```env
# PostgreSQL Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=your_database_name
DB_USER=your_database_user
DB_PASSWORD=your_database_password

# JWT Authentication
JWT_SECRET_KEY=your_secure_secret_key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Groq AI
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
```

**Important:**
- Replace the example values with your own configuration.
- Never commit `.env` or expose API keys, database passwords, or JWT secrets.
- Use a strong, randomly generated JWT secret in production.
- Keep `.env.example` free of real credentials.

### 6. Configure PostgreSQL

Create a PostgreSQL database and user matching your `.env` configuration.

The backend connects to PostgreSQL using SQLAlchemy and the Psycopg 3 driver.

### 7. Run Database Migrations

From the `backend/` directory:

```bash
alembic upgrade head
```

This applies all available migrations to the configured database.

To check the current migration revision:

```bash
alembic current
```

To view migration history:

```bash
alembic history
```

### 8. Start the Backend Server

```bash
uvicorn app.main:app --reload
```

The development API will be available at:

```text
http://127.0.0.1:8000
```

## API Documentation

FastAPI automatically generates interactive API documentation.

| Resource | URL |
|---|---|
| API Root | `http://127.0.0.1:8000/` |
| Health Check | `http://127.0.0.1:8000/health` |
| Swagger UI | `http://127.0.0.1:8000/docs` |
| ReDoc | `http://127.0.0.1:8000/redoc` |
| OpenAPI Schema | `http://127.0.0.1:8000/openapi.json` |

## API Modules

The backend organizes its endpoints into the following modules:

| Module | Prefix | Responsibility |
|---|---|---|
| Authentication | `/auth` | Registration and login |
| Users | `/users` | User listing, profiles, and avatars |
| Chats | `/chats` | Private and group chats, messages, and read receipts |
| AI | `/ai` | AI conversations and generated responses |

The API uses JWT authentication for protected HTTP endpoints.

## WebSocket Communication

The chat module provides WebSocket communication for real-time messaging.

The chat WebSocket route follows this pattern:

```text
/ws/{chat_id}
```

The route is registered under the chat router prefix.

WebSocket functionality supports real-time chat communication and associated chat activity, including typing indicators and online status.

## AI Integration

The AI service integrates with Groq through its Python SDK.

Configuration is controlled through:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
```

AI functionality includes:
- Creating AI conversations.
- Sending messages and generating AI responses.
- Retrieving conversation history.
- Retrieving messages for a conversation.
- Deleting conversations.

## File Uploads

User avatar images are processed using Pillow and stored locally in:

```text
backend/uploads/avatars/
```

Uploaded files are served through the `/uploads` static route.

**Production note:** Local application filesystems may be temporary or ephemeral on cloud hosting platforms. Configure persistent storage or external object storage if uploaded avatars must survive deployments and restarts.

## CORS Configuration

The backend currently allows the local frontend origins:

```text
http://localhost:3000
http://192.168.0.154:3000
```

Before production deployment, update the allowed origins in `app/main.py` to include your deployed frontend domain.

Use HTTPS origins in production and avoid unrestricted origins when credentials are enabled.

## Deployment Notes

The backend is designed to run as a FastAPI application using Uvicorn.

For production deployment:

1. Configure a production PostgreSQL database.
2. Set all required environment variables in the hosting provider.
3. Apply database migrations using `alembic upgrade head`.
4. Start the application with Uvicorn.
5. Configure CORS for the deployed frontend.
6. Configure persistent or external storage for uploaded avatars.
7. Keep all secrets outside source control.

Example production start command:

```bash
alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## License

This project is maintained as a personal portfolio project. Add a license file if you intend to distribute it under a specific open-source license.

---

**Developed as part of the AI Real-Time Chat application.**