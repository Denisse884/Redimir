# crear_tabla_tokens.py
# Script simple para crear la tabla de tokens en PostgreSQL

from database import engine
from models import Base, PasswordResetToken

def crear_tabla():
    """Crea la tabla password_reset_tokens si no existe"""
    try:
        # Esto creará SOLO la tabla PasswordResetToken
        PasswordResetToken.__table__.create(engine, checkfirst=True)
        print("✓ Tabla 'password_reset_tokens' creada exitosamente")
        print("✓ El sistema de recuperación de contraseña está listo")
    except Exception as e:
        print(f"✗ Error al crear la tabla: {e}")

if __name__ == "__main__":
    print("Creando tabla de tokens de recuperación...")
    crear_tabla()
