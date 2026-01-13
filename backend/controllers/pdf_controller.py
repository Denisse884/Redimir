# controllers/pdf_controller.py
from fastapi import UploadFile, File, HTTPException, APIRouter, Depends
import shutil
from typing import Optional
from sqlalchemy.orm import Session
from database import SessionLocal
from models import Certificado
from schemas import  CertificadoResponse
from file_utils import allowed_file, generate_unique_filename, get_file_path

router = APIRouter(prefix="/pdf", tags=["PDF"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/subir/", response_model=CertificadoResponse)
async def subir_pdf(
    cliente: str,
    tipo: str,  # ← NUEVO: Recibe el tipo
    file: UploadFile = File(...),
    reciclado_id: Optional[int] = None,  # ← NUEVO: ID del registro de reciclado
    db: Session = Depends(get_db)
):
    # Validaciones
    if not file.filename:
        raise HTTPException(status_code=400, detail="Nombre de archivo no válido")
    if not allowed_file(file.filename):
        raise HTTPException(status_code=400, detail="Solo se permiten archivos .pdf")
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="El archivo no es un PDF válido")

    # Generar nombre único
    unique_filename = generate_unique_filename(file.filename)
    file_path = get_file_path(unique_filename)
    file_url = f"/uploads/{unique_filename}"

    # Guardar archivo
    try:
        with file_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al guardar archivo: {str(e)}")

    # Guardar en BD con tipo y reciclado_id
    db_certificado = Certificado(
        cliente=cliente,
        tipo=tipo,  # ← AQUÍ SE GUARDA EL TIPO
        ruta=file_url,
        reciclado_id=reciclado_id  # ← AQUÍ SE GUARDA EL ID DEL RECICLADO
    )
    db.add(db_certificado)
    db.commit()
    db.refresh(db_certificado)

    return db_certificado


@router.get("/listar/")
async def listar_pdfs(db: Session = Depends(get_db)):
    """
    Lista TODOS los certificados PDF guardados.
    Simple, sin paginación ni filtros.
    """
    certificados = db.query(Certificado).all()

    base_url = "http://localhost:8000"  # Cambia si usas otro puerto/dominio
    response = [
        {
            "id": cert.id,
            "cliente": cert.cliente,
            "tipo": cert.tipo,
            "ruta": cert.ruta,
            "fecha_generacion": cert.fecha_generacion.isoformat(),
            "url": f"{base_url}{cert.ruta}"
        }
        for cert in certificados
    ]

    return response



@router.get("/por-reciclado/{reciclado_id}")
async def obtener_pdf_por_reciclado(reciclado_id: int, db: Session = Depends(get_db)):
    """
    Busca el certificado PDF asociado a un registro de reciclado
    """
    certificado = db.query(Certificado).filter(Certificado.reciclado_id == reciclado_id).first()

    if not certificado:
        raise HTTPException(status_code=404, detail="No se encontró certificado para este registro")

    base_url = "http://localhost:8000"  # Cambia si usas otro puerto/dominio
    return {
        "id": certificado.id,
        "cliente": certificado.cliente,
        "tipo": certificado.tipo,
        "ruta": certificado.ruta,
        "fecha_generacion": certificado.fecha_generacion.isoformat(),
        "url": f"{base_url}{certificado.ruta}",
        "reciclado_id": certificado.reciclado_id
    }


@router.delete("/{pdf_id}/")
async def eliminar_pdf(pdf_id: int, db: Session = Depends(get_db)):
    cert = db.query(Certificado).filter(Certificado.id == pdf_id).first()
    if not cert:
        raise HTTPException(404, "PDF no encontrado")

    # Borrar archivo físico
    file_path = get_file_path(cert.ruta.split("/")[-1])
    if file_path.exists():
        file_path.unlink()

    # Borrar de BD
    db.delete(cert)
    db.commit()
    return {"message": "PDF eliminado"}