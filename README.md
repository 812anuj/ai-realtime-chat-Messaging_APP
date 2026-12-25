# AI Real-Time Chat Application

A full-stack real-time chat application built with **Next.js, TypeScript, FastAPI, PostgreSQL, and Groq AI**. It supports real-time messaging, private and group conversations, user authentication, and AI-powered conversations.

## Features

- **User Authentication** – Secure registration and login using JWT and Argon2 password hashing.
- **Real-Time Messaging** – Instant communication using WebSockets.
- **Private & Group Chats** – Create conversations and manage participants.
- **Message Management** – Send, edit, and delete messages.
- **Online Status** – Real-time typing indicators and user activity.
- **Read Receipts** – Track message read status.
- **User Profiles** – Manage profile information and avatar uploads.
- **AI Chat Assistant** – AI-powered conversations using Groq.
- **Conversation Management** – Create, view, and delete AI conversations.

## Tech Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS

### Backend
- Python
- FastAPI
- SQLAlchemy
- Alembic
- PyJWT
- Argon2
- WebSockets

### Database & AI
- PostgreSQL
- Neon
- Groq API

## Project Architecture

```text
ai-realtime-chat/
│
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── database/
│   │   └── main.py
│   ├── alembic/
│   ├── requirements.txt
│   └── README.md
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── public/
│   └── package.json
│
└── README.md
```

## Live Deployment

- **Frontend:** [Add your Vercel URL]
- **Backend API:** https://ai-realtime-chat-wxaf.onrender.com
- **API Documentation:** https://ai-realtime-chat-wxaf.onrender.com/docs

## Environment Variables

### Backend

Create a `.env` file inside the `backend` directory.

```env
DB_HOST=your_database_host
DB_PORT=5432
DB_NAME=your_database_name
DB_USER=your_database_user
DB_PASSWORD=your_database_password

JWT_SECRET_KEY=your_secret_key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=your_groq_model
```

### Frontend

Create a `.env.local` file inside the `frontend` directory.

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
NEXT_PUBLIC_WS_URL=ws://127.0.0.1:8000
```

For production, configure these variables in Vercel using your deployed backend URL.

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/812anuj/ai-realtime-chat.git
cd ai-realtime-chat
```

### 2. Backend Setup

```bash
cd backend

python -m venv venv
```

Activate the virtual environment:

**Windows:**
```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your `.env` file, then run database migrations:

```bash
alembic upgrade head
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

Backend runs at `http://127.0.0.1:8000`.

API documentation: `http://127.0.0.1:8000/docs`.

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install
```

Configure `.env.local`, then start the development server:

```bash
npm run dev
```

Frontend runs at `http://localhost:3000`.

## Security

- Environment files containing secrets are excluded from Git.
- Passwords are hashed using Argon2.
- JWT is used for authentication.
- Configure CORS with trusted frontend origins in production.

## Author

**Anuj Mendhe**

- GitHub: [812anuj](https://github.com/812anuj)
- LinkedIn: [Anuj Mendhe](https://www.linkedin.com/in/anuj-mendhe-005673325/)
- Portfolio: [Visit Portfolio](https://dapper-semifreddo-0d087f.netlify.app/)

---

If you find this project interesting, feel free to explore the repository and share your feedback!