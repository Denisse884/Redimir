from sqlalchemy.orm import Session
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from models import Transporte
from schemas import TransporteCreate, TransporteResponse
from database import SessionLocal
from datetime import date

router = APIRouter(prefix="/transporte", tags=["transporte"])


# === DB Dependency ===
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# === CALCULAR TOTAL ===
def calcular_total(datos: TransporteCreate) -> float:
    total_residuos = (
            datos.plastico + datos.vidrio + datos.carton +
            datos.papel + datos.latas_aluminio + datos.latas_conserva
    )
    total_palets = datos.peso_palets
    total_carretes = datos.peso_carretes

    return total_residuos + total_palets + total_carretes


# === POST: Crear registro de transporte ===
@router.post("/", response_model=TransporteResponse, status_code=status.HTTP_201_CREATED)
def crear_transporte(transporte: TransporteCreate, db: Session = Depends(get_db)):
    try:
        # Validar que al menos haya algún peso
        total_kg = calcular_total(transporte)
        if total_kg <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Debe ingresar al menos un residuo, palet o carrete con peso mayor a 0"
            )

        # Crear objeto de base de datos
        db_transporte = Transporte(
            **transporte.model_dump(),
            total_kg=total_kg
        )

        db.add(db_transporte)
        db.commit()
        db.refresh(db_transporte)

        return db_transporte

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al crear registro: {str(e)}"
        )


# === GET: Obtener todos los transportes - SIN PAGINACIÓN ===
@router.get("/", response_model=List[TransporteResponse])
def obtener_transportes(db: Session = Depends(get_db)):
    try:
        transportes = db.query(Transporte).all()  # ← Sin offset/limit
        return transportes
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al obtener transportes: {str(e)}"
        )


# === GET: Obtener transporte por ID ===
@router.get("/{transporte_id}", response_model=TransporteResponse)
def obtener_transporte(transporte_id: int, db: Session = Depends(get_db)):
    try:
        transporte = db.query(Transporte).filter(Transporte.id == transporte_id).first()
        if not transporte:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transporte no encontrado"
            )
        return transporte
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al obtener transporte: {str(e)}"
        )


# === PUT: Actualizar transporte ===
@router.put("/{transporte_id}", response_model=TransporteResponse)
def actualizar_transporte(
        transporte_id: int,
        transporte_update: TransporteCreate,
        db: Session = Depends(get_db)
):
    try:
        db_transporte = db.query(Transporte).filter(Transporte.id == transporte_id).first()
        if not db_transporte:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transporte no encontrado"
            )

        # Validar total
        total_kg = calcular_total(transporte_update)
        if total_kg <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Debe ingresar al menos un residuo, palet o carrete con peso mayor a 0"
            )

        # Actualizar campos
        for field, value in transporte_update.model_dump().items():
            setattr(db_transporte, field, value)

        db_transporte.total_kg = total_kg

        db.commit()
        db.refresh(db_transporte)

        return db_transporte

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al actualizar transporte: {str(e)}"
        )


# === DELETE: Eliminar transporte ===
@router.delete("/{transporte_id}")
def eliminar_transporte(transporte_id: int, db: Session = Depends(get_db)):
    try:
        db_transporte = db.query(Transporte).filter(Transporte.id == transporte_id).first()
        if not db_transporte:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transporte no encontrado"
            )

        db.delete(db_transporte)
        db.commit()

        return {"message": "Transporte eliminado correctamente"}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al eliminar transporte: {str(e)}"
        )