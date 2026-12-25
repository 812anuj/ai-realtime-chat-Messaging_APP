# AI Chat App — Frontend

A modern, AI-powered real-time chat application built with Next.js, React, and TypeScript.

## Features

- User authentication with JWT.
- Private one-to-one messaging.
- Group conversations and group management.
- Real-time messaging using WebSockets.
- Online/offline user status.
- Typing indicators.
- Message editing and deletion.
- AI assistant powered by Groq.
- AI conversation history and management.
- Markdown rendering for AI responses, including code blocks and tables.

## Technology Stack

- **Framework:** Next.js 16
- **Library:** React 19
- **Language:** TypeScript
- **Styling:** Tailwind CSS 4
- **Icons:** Lucide React
- **AI Markdown:** React Markdown, Remark GFM, Rehype Highlight
- **Backend:** FastAPI
- **Communication:** REST API and WebSockets

## Project Structure

```text
frontend/
├── app/
│   ├── components/
│   │   ├── ai/
│   │   ├── chat/
│   │   └── layout/
│   ├── lib/
│   ├── types/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── public/
├── .env.local
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── package-lock.json
└── tsconfig.json
```

## Requirements

- Node.js 22 or compatible version.
- npm.
- Running FastAPI backend.

## Installation

```bash
npm install
```

## Environment Variables

Create a `.env.local` file in the frontend directory.

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
NEXT_PUBLIC_WS_URL=ws://127.0.0.1:8000
```

Update these URLs when deploying the application.

## Run Locally

Start the development server:

```bash
npm run dev
```

Open:

http://localhost:3000

## TypeScript Check

```bash
npx tsc --noEmit
```

## Production Build

```bash
npm run build
```

Start the production server:

```bash
npm start
```

## Backend

The frontend communicates with a FastAPI backend through REST APIs and WebSockets.

The backend handles authentication, chat operations, database management, and AI integration.

## Deployment

The frontend is intended for deployment on Render.

Configure the production API and WebSocket environment variables in the hosting platform before deployment.

---

**Project:** AI Chat App  
**Frontend:** Next.js + TypeScript  
**Backend:** FastAPI + PostgreSQL  
**AI Integration:** Groq