# models.py
from sqlalchemy import Column, Integer, String,Float, DateTime ,Date
from sqlalchemy.orm import validates

from database import Base
from datetime import datetime

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    role = Column(String, nullable=False)
    empresa_id = Column(Integer, nullable=True)  # ID de la empresa asociada (para rol client)

    # Validación básica de email a nivel de modelo
    @validates("email")
    def validate_email(self, key, address):
        if not address or "@" not in address:
            raise ValueError("Email inválido")
        # Normalizamos a minúsculas para evitar duplicados tipo Pepe@gmail.com y pepe@gmail.com
        return address.lower()

    def __repr__(self):
        return f"<User {self.email}>"


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    token = Column(String(255), unique=True, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    used = Column(Integer, default=0, nullable=False)  # 0 = no usado, 1 = usado

    def __repr__(self):
        return f"<PasswordResetToken {self.token[:10]}...>"


class Certificado(Base):
    __tablename__ = "certificados"

    id = Column(Integer, primary_key=True, index=True)
    cliente = Column(String, nullable=False)
    fecha_generacion = Column(DateTime, default=datetime.utcnow)
    tipo = Column(String, nullable=False)
    ruta = Column(String, nullable=False)  # Ej: "/uploads/abc123.pdf"
    reciclado_id = Column(Integer, nullable=True)  # ID del registro de reciclado asociado


class Empresa(Base):
    __tablename__ = "empresas"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, nullable=False)
    email = Column(String, nullable=True)  # Email de contacto de la empresa


class Transporte(Base):
    __tablename__ = "transportes"

    id = Column(Integer, primary_key=True, index=True)
    empresa = Column(String, nullable=False)
    direccion = Column(String, nullable=False)
    fecha = Column(Date, nullable=False)

    # Tipos de residuos
    plastico = Column(Float, default=0)
    vidrio = Column(Float, default=0)
    carton = Column(Float, default=0)
    papel = Column(Float, default=0)
    latas_aluminio = Column(Float, default=0)
    latas_conserva = Column(Float, default=0)
    destino = Column(String, nullable=False)
    cantidad_palets = Column(Integer, default=0)
    peso_palets = Column(Float, default=0)
    cantidad_carretes = Column(Integer, default=0)
    peso_carretes = Column(Float, default=0)
    total_kg = Column(Float, default=0)
    fecha_creacion = Column(DateTime, default=datetime.utcnow)


class Reciclados(Base):
    __tablename__ = "reciclados"

    id = Column(Integer, primary_key=True, index=True)

    # Materiales en KG
    plastico = Column(Float, nullable=False, default=0.0)
    vidrio = Column(Float, nullable=False, default=0.0)
    carton = Column(Float, nullable=False, default=0.0)
    papel = Column(Float, nullable=False, default=0.0)
    aluminio = Column(Float, nullable=False, default=0.0)
    conservas = Column(Float, nullable=False, default=0.0)
    tetrapack = Column(Float, nullable=False, default=0.0)  # ← NUEVO

    # Pallets en UNIDADES
    pallets = Column(Integer, nullable=False, default=0)  # ← NUEVO

    # Datos de ubicación y tiempo
    empresa = Column(String, nullable=False, index=True)
    mes = Column(String, nullable=False)  # "Enero", "Febrero", etc.
    año = Column(Integer, nullable=False)
    semana = Column(Integer, nullable=False)  # 1 a 5
    dia = Column(Integer, nullable=False)  # 1 a 31

    # Total en KG (excepto pallets)
    total = Column(Float, nullable=False)  # Solo suma los kg

    # Fecha real del traslado (usada para ordenar y filtrar)
    fecha_traslado = Column(Date, nullable=False, index=True)




