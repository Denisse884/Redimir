# utils.py
import hashlib

def hash_password(password: str) -> str:
    salt = "redimir_2025"
    return hashlib.sha256((password + salt).encode()).hexdigest()