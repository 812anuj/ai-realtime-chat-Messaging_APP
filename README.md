# AI Real-Time Chat Application

A full-stack, AI-powered real-time messaging application built with **Next.js, TypeScript, FastAPI, PostgreSQL, and Groq AI**. It provides secure authentication, private and group conversations, real-time communication, user profile management, and AI-powered conversations.

## Features

- **User Authentication** – Secure registration and login using JWT and Argon2 password hashing.
- **Real-Time Messaging** – Instant communication using WebSockets.
- **Private & Group Chats** – Create private conversations and group chats.
- **Message Management** – Send, edit, and delete messages.
- **Online Status** – Real-time online/offline presence and typing indicators.
- **Read Receipts** – Track message read status.
- **User Profiles** – Update full name, bio, and profile information.
- **Profile Picture Uploads** – Upload, display, and delete profile avatars.
- **User Discovery** – Search users and start new conversations.
- **AI Chat Assistant** – AI-powered conversations using Groq.
- **AI Conversation Management** – Create, view, and delete AI conversations.
- **Markdown Support** – Render AI responses with code blocks, tables, and syntax highlighting.

## Tech Stack

### Frontend
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- Lucide React
- React Markdown
- Remark GFM
- Rehype Highlight

### Backend
- Python
- FastAPI
- SQLAlchemy
- Alembic
- PyJWT
- Argon2
- WebSockets
- Pillow (image processing)

### Database & AI
- PostgreSQL
- Neon PostgreSQL
- Groq API

### Deployment
- Vercel – Frontend
- Render – Backend
- Neon – Database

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
│   ├── uploads/
│   ├── alembic/
│   ├── requirements.txt
│   └── README.md
│
├── frontend/
│   ├── app/
│   │   ├── components/
│   │   │   ├── ai/
│   │   │   ├── chat/
│   │   │   ├── layout/
│   │   │   ├── profile/
│   │   │   └── users/
│   │   ├── lib/
|   |   ├── dashboard
|   |   ├── login
|   |   ├── register
│   │   ├── types/
│   │   └── page.tsx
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

Use the exact database and application variable names expected by your backend configuration.

### Frontend

Create a `.env.local` file inside the `frontend` directory.

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
NEXT_PUBLIC_WS_URL=ws://127.0.0.1:8000
```

For production, configure these variables in Vercel using your deployed backend URL.

## Local Setup

### 1. Clone the Repository

```bash
git clone https://github.com/812anuj/ai-realtime-chat.git
cd ai-realtime-chat
```

### 2. Backend Setup

```bash
cd backend

python -m venv venv
```

Activate the virtual environment.

**Windows PowerShell:**

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your `.env` file and run database migrations:

```bash
alembic upgrade head
```

Start the FastAPI server:

```bash
uvicorn app.main:app --reload
```

Backend runs at:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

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

Frontend runs at:

http://localhost:3000

## Development Commands

TypeScript validation:

```bash
npx tsc --noEmit
```

Production build:

```bash
npm run build
```

Start production server:

```bash
npm start
```

## Security

- Environment files containing secrets are excluded from Git.
- Passwords are securely hashed using Argon2.
- JWT-based authentication protects user endpoints.
- File uploads are validated for supported image formats and size.
- CORS is configured for trusted frontend origins.

## Author

**Anuj Mendhe**

- GitHub: [812anuj](https://github.com/812anuj)
- LinkedIn: [Anuj Mendhe](https://www.linkedin.com/in/anuj-mendhe-005673325/)
- Portfolio: [Visit Portfolio](https://dapper-semifreddo-0d087f.netlify.app/)

---

If you find this project interesting, feel free to explore the repository and share your feedback!