# AI Real-Time Chat App

A full-stack, AI-powered real-time messaging application built with **Next.js, TypeScript, FastAPI, and PostgreSQL**. The application supports private messaging, group conversations, live user presence, profile management, and an integrated AI assistant powered by Groq.

## Features

### Authentication & User Management
- User registration and login with JWT authentication.
- Secure password hashing.
- User search and discovery.
- Profile editing with full name and bio.
- Profile picture upload and deletion.
- Display profile pictures and user information across user lists and conversations.

### Real-Time Messaging
- Private one-to-one conversations.
- Group conversations.
- Real-time messaging using WebSockets.
- Online/offline user status.
- Typing indicators.
- Message editing and deletion.
- Conversation history.

### AI Assistant
- AI-powered conversations using Groq.
- AI conversation history and management.
- Markdown rendering for AI responses.
- Code block and table support.
- Syntax highlighting.

## Technology Stack

| Category | Technology |
|---|---|
| Frontend Framework | Next.js 16 |
| UI Library | React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Icons | Lucide React |
| Backend | FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Migrations | Alembic |
| Authentication | JWT |
| Real-Time Communication | WebSockets |
| AI Integration | Groq |
| AI Markdown | React Markdown, Remark GFM, Rehype Highlight |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |
| Database Hosting | Neon PostgreSQL |

## Project Structure

```text
ai-realtime-chat/
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── uploads/
│   ├── alembic/
│   ├── alembic.ini
│   └── requirements.txt
│
├── frontend/
│   ├── app/
│   │   ├── components/
│   │   │   ├── ai/
│   │   │   ├── chat/
│   │   │   ├── layout/
│   │   │   ├── profile/
│   │   │   └── users/
|   |   ├── dashboard
|   |   ├── login
|   |   ├── register
│   │   ├── lib/
│   │   ├── types/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── public/
│   ├── package.json
│   └── tsconfig.json
│
└── README.md
```

## Requirements

- Node.js 22 or compatible version.
- Python 3.12 or compatible version.
- npm.
- PostgreSQL database.
- Groq API key.

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/812anuj/ai-realtime-chat.git
cd ai-realtime-chat
```

### 2. Backend Setup

Navigate to the backend:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your backend environment variables in a `.env` file using the variable names required by your backend configuration.

Run database migrations:

```bash
alembic upgrade head
```

Start the FastAPI server:

```bash
uvicorn app.main:app --reload
```

Backend API:

http://127.0.0.1:8000

Interactive API documentation:

http://127.0.0.1:8000/docs

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
NEXT_PUBLIC_WS_URL=ws://127.0.0.1:8000
```

Start the development server:

```bash
npm run dev
```

Open the application:

http://localhost:3000

## Development & Build Commands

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

## Deployment

The application uses the following deployment services:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** Neon PostgreSQL

Configure the appropriate production environment variables in each hosting platform.

Frontend environment variables:

```env
NEXT_PUBLIC_API_URL=https://your-backend-url
NEXT_PUBLIC_WS_URL=wss://your-backend-url
```

The backend must allow requests from the deployed frontend origin through CORS configuration.

## Future Improvements

- Message read receipts.
- File and image sharing in conversations.
- Push notifications.
- Message reactions.
- Improved group administration.
- Persistent cloud storage for profile pictures and shared files.

---

## Author

**Anuj Mendhe**

- GitHub: https://github.com/812anuj
- LinkedIn: https://www.linkedin.com/in/anuj-mendhe-005673325/
- Portfolio: https://dapper-semifreddo-0d087f.netlify.app/

---

**Project:** AI Real-Time Chat App  
**Frontend:** Next.js + TypeScript  
**Backend:** FastAPI + PostgreSQL  
**AI Integration:** Groq