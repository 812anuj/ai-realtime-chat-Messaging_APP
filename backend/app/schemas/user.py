from pydantic import BaseModel, Field


# Data required when registering a user
class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    email: str = Field(max_length=100)
    password: str = Field(min_length=8)

class UserProfileUpdate(BaseModel):
    full_name: str | None = Field(
        default=None,
        max_length=100
    )

    bio: str | None = Field(
        default=None,
        max_length=500
    )


# Data returned after successful registration
class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    full_name: str | None = None
    bio: str | None = None
    avatar_url: str | None = None
    is_online: bool

# Data required when logging in
class UserLogin(BaseModel):
    email: str
    password: str

# Data returned after successful login
class TokenResponse(BaseModel):
    access_token: str
    token_type: str