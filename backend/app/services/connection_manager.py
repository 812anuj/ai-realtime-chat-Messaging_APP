from fastapi import WebSocket, WebSocketDisconnect


class ConnectionManager:

    def __init__(self):
        # Stores WebSocket connections for each chat
        self.active_connections: dict[int, list[WebSocket]] = {}

        # Stores all active WebSocket connections for each user
        self.user_connections: dict[int, list[WebSocket]] = {}

    async def connect(
        self,
        websocket: WebSocket,
        chat_id: int,
        user_id: int
    ):
        await websocket.accept()

        # STEP 1: Add connection to the chat
        if chat_id not in self.active_connections:
            self.active_connections[chat_id] = []

        self.active_connections[chat_id].append(websocket)

        # STEP 2: Add connection to the user
        if user_id not in self.user_connections:
            self.user_connections[user_id] = []

        self.user_connections[user_id].append(websocket)

    def disconnect(
        self,
        websocket: WebSocket,
        chat_id: int,
        user_id: int
    ):
        # STEP 1: Remove connection from the chat
        if chat_id in self.active_connections:
            if websocket in self.active_connections[chat_id]:
                self.active_connections[chat_id].remove(websocket)

            if not self.active_connections[chat_id]:
                del self.active_connections[chat_id]

        # STEP 2: Remove connection from the user
        if user_id in self.user_connections:
            if websocket in self.user_connections[user_id]:
                self.user_connections[user_id].remove(websocket)

            # If no connections remain, user is offline
            if not self.user_connections[user_id]:
                del self.user_connections[user_id]
                return True

        return False

    async def broadcast(
        self,
        chat_id: int,
        message: dict,
        exclude=None
    ):
        connections = self.active_connections.get(chat_id, [])

        for connection in connections.copy():
            if connection is exclude:
                continue

            try:
                await connection.send_json(message)

            except WebSocketDisconnect:
                if connection in connections:
                    connections.remove(connection)


manager = ConnectionManager()



