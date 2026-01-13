# controllers/certificado_controller.py
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from database import SessionLocal
from models import Transporte, Reciclados, Empresa, Certificado
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from datetime import datetime
import os
from pathlib import Path
from email_service import send_certificate_email

router = APIRouter(prefix="/certificado", tags=["certificado"])

# Carpeta donde se guardan los PDFs
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def generar_pdf_trazabilidad(transporte: Transporte, filename: str):
    """
    Genera un PDF de certificado de trazabilidad basado en un registro de transporte
    """
    filepath = UPLOAD_DIR / filename
    c = canvas.Canvas(str(filepath), pagesize=letter)
    width, height = letter

    # Título
    c.setFont("Helvetica-Bold", 20)
    c.drawCentredString(width/2, height - 50, "CERTIFICADO DE TRAZABILIDAD")
    c.drawCentredString(width/2, height - 75, "DE RESIDUOS")

    # Información del certificado
    y = height - 120
    c.setFont("Helvetica", 12)

    # Empresa
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "Empresa/Institución:")
    c.setFont("Helvetica", 12)
    c.drawString(200, y, transporte.empresa)
    y -= 25

    # Dirección
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "Dirección:")
    c.setFont("Helvetica", 12)
    c.drawString(200, y, transporte.direccion)
    y -= 25

    # Destino
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "Destino:")
    c.setFont("Helvetica", 12)
    c.drawString(200, y, transporte.destino)
    y -= 25

    # Fecha
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "Fecha de Traslado:")
    c.setFont("Helvetica", 12)
    c.drawString(200, y, transporte.fecha.strftime("%d/%m/%Y"))
    y -= 40

    # Residuos
    c.setFont("Helvetica-Bold", 14)
    c.drawString(50, y, "RESIDUOS TRANSPORTADOS (kg)")
    y -= 25

    residuos = [
        ("Plástico", transporte.plastico),
        ("Vidrio", transporte.vidrio),
        ("Cartón", transporte.carton),
        ("Papel", transporte.papel),
        ("Latas Aluminio", transporte.latas_aluminio),
        ("Latas Conserva", transporte.latas_conserva),
    ]

    c.setFont("Helvetica", 11)
    for nombre, cantidad in residuos:
        if cantidad > 0:
            c.drawString(70, y, f"{nombre}:")
            c.drawRightString(300, y, f"{cantidad:,.2f} kg")
            y -= 20

    # Pallets y Carretes
    if transporte.cantidad_palets > 0:
        y -= 10
        c.setFont("Helvetica-Bold", 12)
        c.drawString(70, y, f"Pallets:")
        c.setFont("Helvetica", 11)
        c.drawRightString(300, y, f"{transporte.cantidad_palets} unid. ({transporte.peso_palets:,.2f} kg)")
        y -= 20

    if transporte.cantidad_carretes > 0:
        c.setFont("Helvetica-Bold", 12)
        c.drawString(70, y, f"Carretes:")
        c.setFont("Helvetica", 11)
        c.drawRightString(300, y, f"{transporte.cantidad_carretes} unid. ({transporte.peso_carretes:,.2f} kg)")
        y -= 20

    # Total
    y -= 20
    c.setFont("Helvetica-Bold", 14)
    c.drawString(70, y, "TOTAL:")
    c.drawRightString(300, y, f"{transporte.total_kg:,.2f} kg")

    # Pie de página
    c.setFont("Helvetica", 9)
    c.drawCentredString(width/2, 50, f"Certificado generado el {datetime.now().strftime('%d/%m/%Y %H:%M')}")
    c.drawCentredString(width/2, 35, "REDIMIR - Sistema de Gestión de Residuos")

    c.save()
    return filepath


@router.get("/trazabilidad/{registro_id}")
async def descargar_certificado_trazabilidad(registro_id: int, tipo: str = "reciclado", db: Session = Depends(get_db)):
    """
    Genera y descarga el PDF del certificado de trazabilidad
    Parámetros:
    - registro_id: ID del registro
    - tipo: "transporte" o "reciclado" (default: "reciclado")
    """
    try:
        if tipo == "transporte":
            # Buscar en tabla transportes
            transporte = db.query(Transporte).filter(Transporte.id == registro_id).first()
            if not transporte:
                raise HTTPException(status_code=404, detail="Registro de transporte no encontrado")

            # Generar nombre del archivo
            filename = f"Certificado_Trazabilidad_{transporte.empresa.replace(' ', '_')}_{transporte.fecha.strftime('%Y%m%d')}_{registro_id}.pdf"

            # Generar el PDF
            filepath = generar_pdf_trazabilidad(transporte, filename)
        else:
            # Buscar en tabla reciclados
            reciclado = db.query(Reciclados).filter(Reciclados.id == registro_id).first()
            if not reciclado:
                raise HTTPException(status_code=404, detail="Registro de reciclado no encontrado")

            # Crear objeto temporal tipo Transporte para reutilizar la función de generación
            # (esto es temporal, idealmente se haría una función separada)
            class RecicladoTemp:
                def __init__(self, r):
                    self.empresa = r.empresa
                    self.direccion = "No especificada"
                    self.destino = "Planta de Reciclaje"
                    self.fecha = r.fecha_traslado
                    self.plastico = r.plastico
                    self.vidrio = r.vidrio
                    self.carton = r.carton
                    self.papel = r.papel
                    self.latas_aluminio = r.aluminio
                    self.latas_conserva = r.conservas
                    self.cantidad_palets = r.pallets
                    self.peso_palets = r.pallets * 20 if r.pallets else 0  # 20kg por pallet
                    self.cantidad_carretes = 0
                    self.peso_carretes = 0
                    self.total_kg = r.total

            temp_transporte = RecicladoTemp(reciclado)
            filename = f"Certificado_Trazabilidad_{reciclado.empresa.replace(' ', '_')}_{reciclado.fecha_traslado.strftime('%Y%m%d')}_{registro_id}.pdf"
            filepath = generar_pdf_trazabilidad(temp_transporte, filename)

        # Retornar el archivo
        return FileResponse(
            path=str(filepath),
            filename=filename,
            media_type="application/pdf"
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al generar certificado: {str(e)}")


@router.post("/enviar")
async def enviar_certificado_por_email(
    data: dict,
    db: Session = Depends(get_db)
):
    """
    Envía el certificado de trazabilidad por email.
    Primero intenta usar el PDF guardado (con fotos), si no existe genera uno nuevo.
    """
    try:
        transporte_id = data.get("registro_id")
        email = data.get("email")
        tipo = data.get("tipo", "transporte")

        if not transporte_id or not email:
            raise HTTPException(status_code=400, detail="Faltan datos: registro_id y email son requeridos")

        filepath = None
        empresa = None

        if tipo == "reciclado":
            # Buscar el registro de reciclado
            reciclado = db.query(Reciclados).filter(Reciclados.id == transporte_id).first()
            if not reciclado:
                raise HTTPException(status_code=404, detail="Registro de reciclado no encontrado")

            empresa = reciclado.empresa

            # PRIMERO: Intentar buscar el PDF guardado (el que tiene fotos)
            certificado_guardado = db.query(Certificado).filter(
                Certificado.reciclado_id == transporte_id
            ).first()

            if certificado_guardado:
                # Usar el PDF guardado (con fotos)
                # La ruta está en formato "/uploads/archivo.pdf"
                filepath = Path("." + certificado_guardado.ruta)  # Agregar "." para la ruta relativa
                print(f"✓ Usando PDF guardado con fotos: {filepath}")
            else:
                # SEGUNDO: Si no existe PDF guardado, generar uno nuevo (sin fotos)
                print(f"⚠ No se encontró PDF guardado, generando uno nuevo sin fotos")

                class RecicladoTemp:
                    def __init__(self, r):
                        self.empresa = r.empresa
                        self.direccion = "No especificada"
                        self.destino = "Planta de Reciclaje"
                        self.fecha = r.fecha_traslado
                        self.plastico = r.plastico
                        self.vidrio = r.vidrio
                        self.carton = r.carton
                        self.papel = r.papel
                        self.latas_aluminio = r.aluminio
                        self.latas_conserva = r.conservas
                        self.cantidad_palets = r.pallets
                        self.peso_palets = r.pallets * 20 if r.pallets else 0
                        self.cantidad_carretes = 0
                        self.peso_carretes = 0
                        self.total_kg = r.total

                temp_transporte = RecicladoTemp(reciclado)
                filename = f"Certificado_Trazabilidad_{reciclado.empresa.replace(' ', '_')}_{reciclado.fecha_traslado.strftime('%Y%m%d')}_{transporte_id}.pdf"
                filepath = generar_pdf_trazabilidad(temp_transporte, filename)

        else:  # tipo == "transporte"
            transporte = db.query(Transporte).filter(Transporte.id == transporte_id).first()
            if not transporte:
                raise HTTPException(status_code=404, detail="Registro de transporte no encontrado")

            empresa = transporte.empresa
            filename = f"Certificado_Trazabilidad_{transporte.empresa.replace(' ', '_')}_{transporte.fecha.strftime('%Y%m%d')}_{transporte_id}.pdf"
            filepath = generar_pdf_trazabilidad(transporte, filename)

        # Verificar que el archivo existe
        if not filepath.exists():
            raise HTTPException(status_code=404, detail="No se pudo encontrar o generar el certificado PDF")

        # Enviar el email con el PDF adjunto
        success = send_certificate_email(email, str(filepath), empresa)

        if not success:
            raise HTTPException(status_code=500, detail="Error al enviar el email")

        return {
            "message": f"Certificado enviado exitosamente a {email}",
            "transporte_id": transporte_id,
            "email": email,
            "empresa": empresa
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al enviar certificado: {str(e)}")


@router.post("/enviar-eco")
async def enviar_certificado_eco_por_email(
    data: dict,
    db: Session = Depends(get_db)
):
    """
    Envía el certificado de ecoequivalencia por email.
    El certificado ya debe estar guardado en la base de datos.
    """
    try:
        certificado_id = data.get("certificado_id")
        email = data.get("email")

        if not certificado_id or not email:
            raise HTTPException(status_code=400, detail="Faltan datos: certificado_id y email son requeridos")

        # Buscar el certificado en la base de datos
        certificado = db.query(Certificado).filter(Certificado.id == certificado_id).first()

        if not certificado:
            raise HTTPException(status_code=404, detail="Certificado no encontrado")

        # Verificar que sea un certificado de ecoequivalencia
        if certificado.tipo != "eco-equivalencia":
            raise HTTPException(status_code=400, detail="El certificado no es de tipo eco-equivalencia")

        # Construir la ruta del archivo
        # La ruta está en formato "/uploads/archivo.pdf"
        filepath = Path("." + certificado.ruta)

        # Verificar que el archivo existe
        if not filepath.exists():
            raise HTTPException(status_code=404, detail="No se pudo encontrar el archivo PDF del certificado")

        # Enviar el email con el PDF adjunto
        success = send_certificate_email(email, str(filepath), certificado.cliente)

        if not success:
            raise HTTPException(status_code=500, detail="Error al enviar el email")

        return {
            "message": f"Certificado de ecoequivalencia enviado exitosamente a {email}",
            "certificado_id": certificado_id,
            "email": email,
            "cliente": certificado.cliente
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al enviar certificado de ecoequivalencia: {str(e)}")
