# routers/auth.py
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from starlette import status

from database import SessionLocal
import controller, schemas
from models import User
from schemas import UserCreate, UserResponse, UserUpdate

router = APIRouter(prefix="/auth", tags=["auth"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user: UserCreate, db: Session = Depends(get_db)):
    created_user = controller.create_user(db, user)
    if not created_user:
        raise HTTPException(400, detail="El email ya está registrado")
    return created_user

@router.get("/users", response_model=List[UserResponse])
def list_all_users(db: Session = Depends(get_db)):
    users = db.query(User).all()
    return users

@router.post("/login")
def login(email: str, password: str, db: Session = Depends(get_db)):
    user = controller.authenticate_user(db, email, password)
    if not user:
        raise HTTPException(401, detail="Credenciales incorrectas")
    return {
        "message": "Login exitoso",
        "user_id": user.id,
        "Role": user.role,
        "full_name": user.full_name,
        "empresa_id": user.empresa_id
    }

@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: int, user_update: UserUpdate, db: Session = Depends(get_db)):
    updated_user = controller.update_user(db, user_id, user_update)
    if not updated_user:
        raise HTTPException(404, detail="Usuario no encontrado")
    return updated_user


# RECUPERACIÓN DE CONTRASEÑA

@router.post("/forgot-password")
def forgot_password(email: str, db: Session = Depends(get_db)):
    """
    Envía un email con link de recuperación de contraseña.
    Solo para usuarios con rol 'admin' o 'client'.
    """
    from email_service import send_password_reset_email

    # Buscar usuario
    user = controller.get_user_by_email(db, email.lower())

    # Por seguridad, siempre retornamos el mismo mensaje (no revelar si el email existe)
    success_message = {
        "message": "Si el email existe, recibirás un correo con instrucciones para recuperar tu contraseña."
    }

    if not user:
        return success_message

    # Solo admin y client pueden recuperar por email
    # Operadores deben contactar al admin
    if user.role not in ["admin", "client"]:
        return success_message

    # Generar token
    token_data = controller.create_password_reset_token(db, email.lower())
    if not token_data:
        return success_message

    # Construir link de recuperación
    # En producción, cambiar localhost por el dominio real
    reset_link = f"http://localhost:5174/reset-password?token={token_data['token']}"

    # Enviar email
    email_sent = send_password_reset_email(
        to_email=user.email,
        reset_link=reset_link,
        user_name=user.full_name or "Usuario"
    )

    if not email_sent:
        print(f"Error al enviar email a {user.email}")
        # Aún así retornamos success_message por seguridad

    return success_message


@router.get("/validate-token/{token}")
def validate_token(token: str, db: Session = Depends(get_db)):
    """
    Valida si un token de recuperación es válido
    """
    validation = controller.validate_reset_token(db, token)
    if not validation:
        raise HTTPException(400, detail="Token inválido o expirado")

    return {
        "valid": True,
        "email": validation["user"].email
    }


@router.post("/reset-password")
def reset_password(token: str, new_password: str, db: Session = Depends(get_db)):
    """
    Resetea la contraseña usando un token válido
    """
    # Validar que la nueva contraseña no esté vacía
    if not new_password or len(new_password) < 6:
        raise HTTPException(400, detail="La contraseña debe tener al menos 6 caracteres")

    # Resetear contraseña
    user = controller.reset_password_with_token(db, token, new_password)
    if not user:
        raise HTTPException(400, detail="Token inválido, expirado o ya usado")

    return {
        "message": "Contraseña actualizada exitosamente",
        "email": user.email
    }


# USUARIOS
