# email_service.py
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders
import os
from dotenv import load_dotenv

load_dotenv()

# ========================================
# CONFIGURACIÓN DE EMAIL - BREVO
# ========================================
SMTP_HOST = os.getenv("SMTP_HOST", "smtp-relay.brevo.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")
FROM_EMAIL = os.getenv("FROM_EMAIL")
FROM_NAME = os.getenv("FROM_NAME", "Redimir - Sistema de Reciclaje")
# ========================================

def send_certificate_email(to_email: str, pdf_path: str, empresa: str):
    """
    Envía un email con el certificado PDF adjunto
    """
    try:
        # Crear el mensaje
        msg = MIMEMultipart()
        msg['From'] = f"{FROM_NAME} <{FROM_EMAIL}>"
        msg['To'] = to_email
        msg['Subject'] = f"Certificado de Reciclaje - {empresa}"

        # Cuerpo del email
        body = f"""
        Estimado/a,

        Adjuntamos el Certificado de Reciclaje correspondiente a {empresa}.

        Gracias por su compromiso con el medio ambiente.

        Saludos cordiales,
        Equipo Redimir
        """
        msg.attach(MIMEText(body, 'plain'))

        # Adjuntar el PDF
        if os.path.exists(pdf_path):
            with open(pdf_path, 'rb') as file:
                part = MIMEBase('application', 'octet-stream')
                part.set_payload(file.read())
                encoders.encode_base64(part)
                part.add_header('Content-Disposition', f'attachment; filename=certificado_{empresa}.pdf')
                msg.attach(part)

        # Enviar el email
        server = smtplib.SMTP(SMTP_HOST, SMTP_PORT)
        server.starttls()
        server.login(SMTP_USER, SMTP_PASSWORD)
        text = msg.as_string()
        server.sendmail(FROM_EMAIL, to_email, text)
        server.quit()

        return {"success": True, "message": "Email enviado correctamente"}

    except Exception as e:
        return {"success": False, "message": f"Error al enviar email: {str(e)}"}


def send_password_reset_email(to_email: str, reset_token: str):
    """
    Envía un email con el enlace para resetear la contraseña
    """
    try:
        # URL del frontend (ajustar según configuración)
        reset_url = f"http://localhost:5173/reset-password?token={reset_token}"

        # Crear el mensaje
        msg = MIMEMultipart()
        msg['From'] = f"{FROM_NAME} <{FROM_EMAIL}>"
        msg['To'] = to_email
        msg['Subject'] = "Recuperación de Contraseña - Redimir"

        # Cuerpo del email en HTML
        html_body = f"""
        <html>
            <body>
                <h2>Recuperación de Contraseña</h2>
                <p>Has solicitado restablecer tu contraseña en Redimir.</p>
                <p>Haz clic en el siguiente enlace para crear una nueva contraseña:</p>
                <p><a href="{reset_url}">Restablecer Contraseña</a></p>
                <p>Este enlace expirará en 1 hora.</p>
                <p>Si no solicitaste este cambio, ignora este correo.</p>
                <br>
                <p>Saludos,<br>Equipo Redimir</p>
            </body>
        </html>
        """
        msg.attach(MIMEText(html_body, 'html'))

        # Enviar el email
        server = smtplib.SMTP(SMTP_HOST, SMTP_PORT)
        server.starttls()
        server.login(SMTP_USER, SMTP_PASSWORD)
        text = msg.as_string()
        server.sendmail(FROM_EMAIL, to_email, text)
        server.quit()

        return {"success": True, "message": "Email de recuperación enviado"}

    except Exception as e:
        return {"success": False, "message": f"Error al enviar email: {str(e)}"}
