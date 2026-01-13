# database.py
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from sqlalchemy.exc import SQLAlchemyError

# Supabase Database (Session Pooler - IPv4 compatible):
DATABASE_URL = "postgresql://postgres.xqnpaprbykthbigcaxeh:2330Nico.@aws-1-us-east-2.pooler.supabase.com:5432/postgres?client_encoding=utf8"

try:
    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True,        # Verifica conexión
        pool_size=5,
        max_overflow=10
    )
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base = declarative_base()
    print("Conexión a PostgreSQL exitosa")
except SQLAlchemyError as e:
    print(f"Error al conectar a la base de datos: {e}")
    raise