# controllers/reciclados_controller.py

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from database import SessionLocal
from models import Reciclados
from schemas import ReciclajeCreate, ReciclajeResponse
from datetime import datetime

router = APIRouter(prefix="/reciclados", tags=["reciclados"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Mapeo de meses en español → número
MESES_MAP = {
    "Enero": 1, "Febrero": 2, "Marzo": 3, "Abril": 4,
    "Mayo": 5, "Junio": 6, "Julio": 7, "Agosto": 8,
    "Septiembre": 9, "Octubre": 10, "Noviembre": 11, "Diciembre": 12
}


# ===================================================================
# GET - Listar todos o filtrar por empresa y/o año (AHORA ES EL PRINCIPAL!)
# ===================================================================
@router.get("/", response_model=List[ReciclajeResponse])
def obtener_reciclados(
    empresa: Optional[str] = Query(None, description="Nombre de la empresa (insensible a mayúsculas y espacios)"),
    año: Optional[int] = Query(None, ge=2000, le=2100, description="Año a filtrar"),
    db: Session = Depends(get_db)
):
    query = db.query(Reciclados)

    if empresa:
        empresa_clean = empresa.strip()
        query = query.filter(Reciclados.empresa.ilike(f"%{empresa_clean}%"))

    if año:
        query = query.filter(Reciclados.año == año)

    resultados = query.order_by(Reciclados.fecha_traslado.desc()).all()

    if not resultados and (empresa or año):
        raise HTTPException(
            status_code=404,
            detail={
                "error": "No se encontraron registros con los filtros aplicados",
                "filtros": {"empresa": empresa.strip() if empresa else None, "año": año},
                "sugerencia": "Prueba sin filtros o verifica los valores"
            }
        )

    return resultados


# ===================================================================
# POST - Crear nuevo reciclado
# ===================================================================
@router.post("/", response_model=ReciclajeResponse, status_code=status.HTTP_201_CREATED)
def crear_reciclado(reciclado: ReciclajeCreate, db: Session = Depends(get_db)):
    if reciclado.semana not in range(1, 6):
        raise HTTPException(400, "La semana debe estar entre 1 y 5")
    if reciclado.dia not in range(1, 32):
        raise HTTPException(400, "El día debe estar entre 1 y 31")
    if reciclado.año < 2020 or reciclado.año > 2100:
        raise HTTPException(400, "Año fuera de rango")
    if reciclado.mes not in MESES_MAP:
        raise HTTPException(400, f"Mes inválido. Usa: {', '.join(MESES_MAP.keys())}")

    try:
        fecha_traslado = datetime(reciclado.año, MESES_MAP[reciclado.mes], reciclado.dia).date()
    except ValueError as e:
        raise HTTPException(400, f"Fecha inválida: {e}")

    total_kg = (
        reciclado.plastico + reciclado.vidrio + reciclado.carton +
        reciclado.papel + reciclado.aluminio + reciclado.conservas +
        reciclado.tetrapack
    )

    nuevo = Reciclados(
        empresa=reciclado.empresa.strip(),
        mes=reciclado.mes,
        año=reciclado.año,
        semana=reciclado.semana,
        dia=reciclado.dia,
        plastico=reciclado.plastico,
        vidrio=reciclado.vidrio,
        carton=reciclado.carton,
        papel=reciclado.papel,
        aluminio=reciclado.aluminio,
        conservas=reciclado.conservas,
        tetrapack=reciclado.tetrapack,
        pallets=reciclado.pallets,
        total=round(total_kg, 2),
        fecha_traslado=fecha_traslado
    )

    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo


# ===================================================================
# PUT - Actualizar registro
# ===================================================================
@router.put("/{id}", response_model=ReciclajeResponse)
def actualizar_reciclado(id: int, reciclado: ReciclajeCreate, db: Session = Depends(get_db)):
    db_reciclado = db.query(Reciclados).filter(Reciclados.id == id).first()
    if not db_reciclado:
        raise HTTPException(404, "Registro no encontrado")

    if reciclado.semana not in range(1, 6):
        raise HTTPException(400, "Semana debe ser 1-5")
    if reciclado.dia not in range(1, 32):
        raise HTTPException(400, "Día debe ser 1-31")
    if reciclado.año < 2020 or reciclado.año > 2100:
        raise HTTPException(400, "Año inválido")
    if reciclado.mes not in MESES_MAP:
        raise HTTPException(400, "Mes inválido")

    try:
        nueva_fecha = datetime(reciclado.año, MESES_MAP[reciclado.mes], reciclado.dia).date()
    except ValueError as e:
        raise HTTPException(400, f"Fecha inválida: {e}")

    total_kg = (
        reciclado.plastico + reciclado.vidrio + reciclado.carton +
        reciclado.papel + reciclado.aluminio + reciclado.conservas +
        reciclado.tetrapack
    )

    update_data = reciclado.model_dump()
    update_data["total"] = round(total_kg, 2)
    update_data["fecha_traslado"] = nueva_fecha
    update_data["empresa"] = reciclado.empresa.strip()

    for key, value in update_data.items():
        setattr(db_reciclado, key, value)

    db.commit()
    db.refresh(db_reciclado)
    return db_reciclado


# ===================================================================
# DELETE - Eliminar registro
# ===================================================================
@router.delete("/{id}")
def eliminar_reciclado(id: int, db: Session = Depends(get_db)):
    reg = db.query(Reciclados).filter(Reciclados.id == id).first()
    if not reg:
        raise HTTPException(404, "Registro no encontrado")

    db.delete(reg)
    db.commit()
    return {"detail": "Registro eliminado correctamente"}