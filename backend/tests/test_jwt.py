import jwt

from app.core.security import create_access_token, SECRET_KEY, ALGORITHM


# User information
user_data = {
    "sub": "1"
}


# Generate token
token = create_access_token(user_data)

print("Generated JWT:")
print(token)


# Decode token to inspect its payload
decoded_data = jwt.decode(
    token,
    SECRET_KEY,
    algorithms=[ALGORITHM]
)

print("\nDecoded JWT data:")
print(decoded_data)