# controller.py
import json
from sqlalchemy.orm import Session
import models, schemas
from utils import hash_password
from datetime import datetime, timedelta
import secrets

# === USUARIOS ===
def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()


def create_user(db: Session, user: schemas.UserCreate):
    # Verificar si el email ya existe
    if get_user_by_email(db, user.email):
        return None

    # Hashear contraseña
    hashed = hash_password(user.password)

    # CREAR EL USUARIO CON EL ROLE (ESTA ES LA LÍNEA QUE FALLABA)
    db_user = models.User(
        email=user.email.lower(),
        hashed_password=hashed,
        full_name=user.full_name,
        role=user.role.strip() if user.role else None,  # ← 100% seguro
        empresa_id=user.empresa_id  # ID de empresa para clientes
    )

    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user




def authenticate_user(db: Session, email: str, password: str):
    user = get_user_by_email(db, email)
    if not user or hash_password(password) != user.hashed_password:
        return None
    return user


def update_user(db: Session, user_id: int, user_update: schemas.UserUpdate):
    # Buscar el usuario por ID
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        return None

    # Actualizar solo los campos que no son None
    if user_update.full_name is not None:
        db_user.full_name = user_update.full_name.strip() if user_update.full_name else None
    if user_update.role is not None:
        db_user.role = user_update.role.strip()
    if user_update.empresa_id is not None:
        db_user.empresa_id = user_update.empresa_id

    db.commit()
    db.refresh(db_user)
    return db_user


# === RECUPERACIÓN DE CONTRASEÑA ===

def create_password_reset_token(db: Session, email: str):
    """
    Crea un token de recuperación de contraseña para un usuario.
    Retorna el token si el usuario existe, None si no existe.
    """
    user = get_user_by_email(db, email)
    if not user:
        return None

    # Generar token único y seguro
    token = secrets.token_urlsafe(32)

    # Token válido por 1 hora
    expires_at = datetime.utcnow() + timedelta(hours=1)

    # Crear registro en la base de datos
    db_token = models.PasswordResetToken(
        user_id=user.id,
        token=token,
        expires_at=expires_at,
        used=0
    )

    db.add(db_token)
    db.commit()
    db.refresh(db_token)

    return {
        "token": token,
        "user": user,
        "expires_at": expires_at
    }


def validate_reset_token(db: Session, token: str):
    """
    Valida que un token de recuperación sea válido:
    - Existe en la base de datos
    - No ha sido usado
    - No ha expirado
    """
    db_token = db.query(models.PasswordResetToken).filter(
        models.PasswordResetToken.token == token
    ).first()

    if not db_token:
        return None

    # Verificar si ya fue usado
    if db_token.used == 1:
        return None

    # Verificar si expiró
    if datetime.utcnow() > db_token.expires_at:
        return None

    # Token válido
    user = db.query(models.User).filter(models.User.id == db_token.user_id).first()
    return {
        "token_data": db_token,
        "user": user
    }


def reset_password_with_token(db: Session, token: str, new_password: str):
    """
    Resetea la contraseña de un usuario usando un token válido.
    Marca el token como usado después de resetear la contraseña.
    """
    validation = validate_reset_token(db, token)
    if not validation:
        return None

    user = validation["user"]
    db_token = validation["token_data"]

    # Actualizar contraseña
    user.hashed_password = hash_password(new_password)

    # Marcar token como usado
    db_token.used = 1

    db.commit()
    db.refresh(user)

    return user



