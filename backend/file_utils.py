# utils/file_utils.py
from pathlib import Path
import uuid
import re

UPLOAD_FOLDER = "uploads"
ALLOWED_EXTENSIONS = {".pdf"}

Path(UPLOAD_FOLDER).mkdir(exist_ok=True)

def allowed_file(filename: str) -> bool:
    return Path(filename).suffix.lower() in ALLOWED_EXTENSIONS

def sanitize_filename(filename: str) -> str:
    """Limpia el nombre del archivo"""
    name = re.sub(r'[^a-zA-Z0-9._-]', '_', filename)
    return name

def generate_unique_filename(original_filename: str) -> str:
    ext = Path(original_filename).suffix.lower()
    return f"{uuid.uuid4()}{ext}"

def get_file_path(filename: str) -> Path:
    return Path(UPLOAD_FOLDER) / filename