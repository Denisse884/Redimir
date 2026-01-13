# Configuración de Email para Recuperación de Contraseña

## Pasos para Configurar Gmail SMTP

### 1. Crear Contraseña de Aplicación en Gmail

1. Ve a tu cuenta de Google: https://myaccount.google.com/
2. En el menú izquierdo, selecciona **Seguridad**
3. Busca la sección **Verificación en dos pasos** y actívala (si no está activada)
4. Una vez activada, busca **Contraseñas de aplicaciones**
5. Selecciona:
   - **Aplicación**: Correo
   - **Dispositivo**: Otro (Escribe "Redimir Backend")
6. Haz clic en **Generar**
7. Copia la contraseña de 16 caracteres que aparece (sin espacios)

### 2. Configurar Variables de Entorno

Crea un archivo `.env` en la carpeta `BackRedimir` con el siguiente contenido:

```env
# Configuración de Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=tu-email@gmail.com
SMTP_PASSWORD=tu-contraseña-de-aplicacion-de-16-caracteres
FROM_EMAIL=noreply@redimir.com
FROM_NAME=Redimir - Sistema de Reciclaje
```

**Importante:**
- Reemplaza `tu-email@gmail.com` con tu email de Gmail
- Reemplaza `tu-contraseña-de-aplicacion-de-16-caracteres` con la contraseña generada en el paso 1

### 3. Actualizar email_service.py

El archivo `email_service.py` ya está configurado para leer las variables de entorno.

Si prefieres configurar directamente en el código (no recomendado por seguridad), edita las líneas 8-13:

```python
SMTP_HOST = "smtp.gmail.com"
SMTP_PORT = 587
SMTP_USER = "tu-email@gmail.com"
SMTP_PASSWORD = "tu-contraseña-de-aplicacion"
FROM_EMAIL = "noreply@redimir.com"
FROM_NAME = "Redimir - Sistema de Reciclaje"
```

### 4. Instalar Dependencias

El módulo `smtplib` ya viene incluido en Python, no necesitas instalar nada adicional.

### 5. Crear la Tabla en la Base de Datos

Ejecuta el script SQL para crear la tabla de tokens:

```bash
# Opción 1: Ejecutar desde psql
psql -U postgres -d nombre_tu_base_de_datos -f create_password_reset_table.sql

# Opción 2: Conectarse a PostgreSQL y ejecutar manualmente
psql -U postgres -d nombre_tu_base_de_datos
```

Luego pega el contenido del archivo `create_password_reset_table.sql`

### 6. Reiniciar el Backend

```bash
uvicorn main:app --reload
```

---

## Probar el Sistema

1. Ve a http://localhost:5174/login
2. Haz clic en "¿Olvidaste tu contraseña?"
3. Ingresa un email de usuario (admin o client)
4. Revisa tu bandeja de entrada
5. Haz clic en el link del email
6. Ingresa nueva contraseña
7. Inicia sesión con la nueva contraseña

---

## Alternativa: Usar Brevo (SendinBlue) - GRATIS

Si no quieres usar Gmail, puedes usar Brevo que tiene 300 emails gratis al día:

1. Crea cuenta en: https://www.brevo.com/
2. Ve a **SMTP & API** → **SMTP**
3. Copia tus credenciales:
   - **Server**: smtp-relay.brevo.com
   - **Port**: 587
   - **Login**: tu-email-brevo
   - **Password**: tu-clave-smtp

4. Actualiza el `.env`:
```env
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=tu-email-brevo
SMTP_PASSWORD=tu-clave-smtp
FROM_EMAIL=tu-email-verificado@dominio.com
FROM_NAME=Redimir
```

---

## Solución de Problemas

### Error: "Authentication failed"
- Verifica que la contraseña de aplicación sea correcta
- Verifica que la verificación en dos pasos esté activada en Gmail

### Error: "Connection refused"
- Verifica que el puerto 587 no esté bloqueado por firewall
- Prueba cambiar a puerto 465 (SSL) y actualiza el código

### Email no llega
- Revisa la carpeta de SPAM
- Verifica que el email del usuario sea correcto
- Verifica los logs del backend para ver errores

### "Token inválido o expirado"
- Los tokens expiran en 1 hora
- Solicita un nuevo link de recuperación
