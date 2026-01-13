# main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import auth
from fastapi.staticfiles import StaticFiles
from controllers.pdf_controller import router as pdf_router
from controllers.reciclados_controller import router as reciclados_router
from controllers.empresa_controller import router as empresa_router
from controllers.transporte_controller import router as transporte_router
from controllers.certificado_controller import router as certificado_router

app = FastAPI(title="Redimir - Controller")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Crear tablas
try:
    Base.metadata.create_all(bind=engine)
    print("Tablas creadas")
except Exception as e:
    print(f"Error al crear tablas: {e}")

app.include_router(auth.router)
app.include_router(pdf_router)
app.include_router(reciclados_router)
app.include_router(empresa_router)
app.include_router(transporte_router)
app.include_router(certificado_router)


# Servir archivos estáticos (PDFs subidos)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")





