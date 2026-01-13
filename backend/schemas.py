# schemas.py
from dataclasses import Field
from datetime import datetime, date
from pydantic import BaseModel
from typing import Optional

#USUARIOS
class UserCreate(BaseModel):
    email: str                  # valida que sea un email válido
    password: str
    full_name: Optional[str] = None
    role: str                        # ← solo un string normal y obligatorio
    empresa_id: Optional[int] = None  # ID de empresa (obligatorio para rol client)

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    empresa_id: Optional[int] = None

class UserResponse(BaseModel):
    id: int
    email: str
    full_name: Optional[str] = None
    role: str
    empresa_id: Optional[int] = None




#EMPRESA
class Empresa(BaseModel):
    id: int
    nombre: str
    email: Optional[str] = None

class EmpresaSchema(BaseModel):
    id: int
    nombre: str
    email: Optional[str] = None

class EmpresaCreate(BaseModel):
    nombre: str
    email: Optional[str] = None


#TRASNPORTE
class TransporteBase(BaseModel):
    empresa: str
    direccion: str
    fecha: date
    plastico: float = 0
    vidrio: float = 0
    carton: float = 0
    papel: float = 0
    latas_aluminio: float = 0
    latas_conserva: float = 0
    destino: str
    cantidad_palets: int = 0
    peso_palets: float = 0
    cantidad_carretes: int = 0
    peso_carretes: float = 0

# Schema para crear
class TransporteCreate(TransporteBase):
    pass

# Schema para response
class TransporteResponse(TransporteBase):
    id: int
    total_kg: float
    fecha_creacion: datetime


#RECICLAJE
class ReciclajeCreate(BaseModel):
    empresa: str
    mes: str
    año: int
    semana: int
    dia: int

    plastico: float = 0.0
    vidrio: float = 0.0
    carton: float = 0.0
    papel: float = 0.0
    aluminio: float = 0.0
    conservas: float = 0.0
    tetrapack: float = 0.0  # ← NUEVO
    pallets: int = 0  # ← NUEVO (unidades)

    class Config:
        from_attributes = True  # ← ESTA LÍNEA ES LA CLAVE


class ReciclajeResponse(ReciclajeCreate):
    id: int
    total: float
    fecha_traslado: date

    class Config:
        from_attributes = True  # ← ESTA LÍNEA ES LA CLAVE

#CERTIFICADOS
class CertificadoCreate(BaseModel):
    cliente: str
    reciclado_id: Optional[int] = None

class CertificadoResponse(BaseModel):
    id: int
    cliente: str
    fecha_generacion: datetime
    tipo: str
    ruta: str
    reciclado_id: Optional[int] = None


    class Config:
        from_attributes = True



