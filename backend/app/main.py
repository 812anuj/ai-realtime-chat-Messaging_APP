from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from app.routes.auth import router as auth_router
from app.routes.users import router as users_router
from app.routes.chats import router as chats_router
from app.routes import ai
from pathlib import Path
from fastapi.staticfiles import StaticFiles

# Create the FastAPI application
app = FastAPI(
    title="AI Real-Time Chat API",
    description="Backend for our AI-powered chat application",
    version="1.0.0",)
app.include_router(auth_router)
app.include_router(users_router)
app.include_router(chats_router)
app.include_router(ai.router)

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app.mount(
    "/uploads",
    StaticFiles(directory=UPLOAD_DIR),
    name="uploads"
)


# Allow our Next.js frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000","http://192.168.0.154:3000","https://frontend-ten-lake-26.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# First API endpoint
@app.get("/")
def home():
    return {"message": "Welcome to AI Real-Time Chat API!"}

# Health check endpoint
@app.get("/health")
def health_check():
    return {"status": "healthy"}


# First WebSocket endpoint
@app.websocket("/ws/chat")
async def chat(websocket: WebSocket):

     # Accept the WebSocket connection
    await websocket.accept()

    try:
        while True:
            # Receive a message from the frontend
            message = await websocket.receive_text()

            # Send a response back
            await websocket.send_text(
                f"Server received: {message}"
            )


    except Exception as e:
        print("WebSocket connection closed")