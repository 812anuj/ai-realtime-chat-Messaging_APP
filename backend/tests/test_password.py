from app.core.security import hash_password, verify_password

password = "Anuj@12345"

# Generate password hash
hashed = hash_password(password)

print("Original password:", password)
print("Hashed password:", hashed)

# Verify correct password
print("Correct password:", verify_password(password, hashed))

# Verify incorrect password
print("Wrong password:", verify_password("Wrong123", hashed))
