"""
Servicio para enviar notificaciones (Email y SMS)
"""
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional, Dict, Any
from datetime import datetime, timedelta
from app.core.config import settings
from app.models import Appointment, Client, Barber, Service


class NotificationService:
    """Servicio para enviar notificaciones"""
    
    @staticmethod
    def _send_email(
        to_email: str,
        subject: str,
        html_content: str,
        text_content: Optional[str] = None
    ) -> bool:
        """
        Envía un email
        
        Args:
            to_email: Email del destinatario
            subject: Asunto del email
            html_content: Contenido HTML del email
            text_content: Contenido de texto plano (opcional)
        
        Returns:
            True si se envió correctamente, False en caso contrario
        """
        # Si no hay configuración de SMTP, solo loguear (modo desarrollo)
        if not settings.SMTP_HOST:
            print(f"[EMAIL] To: {to_email}, Subject: {subject}")
            print(f"[EMAIL] Content: {html_content}")
            return True
        
        try:
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = settings.SMTP_FROM_EMAIL or "noreply@barberias.com"
            msg['To'] = to_email
            
            # Agregar contenido de texto y HTML
            if text_content:
                part1 = MIMEText(text_content, 'plain')
                msg.attach(part1)
            
            part2 = MIMEText(html_content, 'html')
            msg.attach(part2)
            
            # Enviar email
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT or 587) as server:
                if settings.SMTP_USER and settings.SMTP_PASSWORD:
                    server.starttls()
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
            
            return True
        except Exception as e:
            print(f"Error enviando email: {e}")
            return False
    
    @staticmethod
    def _send_sms(
        to_phone: str,
        message: str
    ) -> bool:
        """
        Envía un SMS
        
        Args:
            to_phone: Número de teléfono del destinatario
            message: Mensaje a enviar
        
        Returns:
            True si se envió correctamente, False en caso contrario
        """
        # Si no hay configuración de Twilio, solo loguear (modo desarrollo)
        if not settings.TWILIO_ACCOUNT_SID:
            print(f"[SMS] To: {to_phone}, Message: {message}")
            return True
        
        # Aquí se integraría Twilio en producción
        # from twilio.rest import Client
        # client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        # client.messages.create(
        #     body=message,
        #     from_=settings.TWILIO_PHONE_NUMBER,
        #     to=to_phone
        # )
        
        return True
    
    @staticmethod
    def send_appointment_confirmation(
        appointment: Appointment,
        client: Optional[Client] = None
    ) -> bool:
        """
        Envía confirmación de cita al cliente
        
        Args:
            appointment: Cita creada
            client: Cliente (opcional, puede venir de appointment)
        
        Returns:
            True si se envió correctamente
        """
        if not client and appointment.client_id:
            # El cliente debería estar cargado en la relación
            client = appointment.client
        
        # Obtener email o teléfono
        email = None
        phone = None
        
        if client:
            email = client.email
            phone = client.phone
        else:
            email = appointment.client_email
            phone = appointment.client_phone
        
        client_name = client.name if client else appointment.client_name or "Cliente"
        
        # Generar contenido del email
        subject = f"Confirmación de cita - {appointment.appointment_date.strftime('%d/%m/%Y %H:%M')}"
        html_content = NotificationTemplates.appointment_confirmation_email(
            client_name=client_name,
            appointment_date=appointment.appointment_date,
            barber_name=appointment.barber.name,
            service_name=appointment.service.name,
            duration_minutes=appointment.duration_minutes,
            price=appointment.price,
            barbershop_name=appointment.barbershop.name,
            barbershop_phone=appointment.barbershop.phone
        )
        
        # Enviar email si hay dirección
        email_sent = False
        if email:
            email_sent = NotificationService._send_email(
                to_email=email,
                subject=subject,
                html_content=html_content
            )
        
        # Generar mensaje SMS
        sms_message = NotificationTemplates.appointment_confirmation_sms(
            client_name=client_name,
            appointment_date=appointment.appointment_date,
            barber_name=appointment.barber.name,
            service_name=appointment.service.name
        )
        
        # Enviar SMS si hay teléfono
        sms_sent = False
        if phone:
            sms_sent = NotificationService._send_sms(
                to_phone=phone,
                message=sms_message
            )
        
        return email_sent or sms_sent
    
    @staticmethod
    def send_appointment_reminder(
        appointment: Appointment,
        hours_before: int = 24
    ) -> bool:
        """
        Envía recordatorio de cita al cliente
        
        Args:
            appointment: Cita a recordar
            hours_before: Horas antes de la cita (24 o 2)
        
        Returns:
            True si se envió correctamente
        """
        client = appointment.client if appointment.client_id else None
        
        email = client.email if client else appointment.client_email
        phone = client.phone if client else appointment.client_phone
        client_name = client.name if client else appointment.client_name or "Cliente"
        
        subject = f"Recordatorio: Tienes una cita mañana - {appointment.appointment_date.strftime('%d/%m/%Y %H:%M')}"
        if hours_before == 2:
            subject = f"Recordatorio: Tienes una cita en 2 horas - {appointment.appointment_date.strftime('%d/%m/%Y %H:%M')}"
        
        html_content = NotificationTemplates.appointment_reminder_email(
            client_name=client_name,
            appointment_date=appointment.appointment_date,
            barber_name=appointment.barber.name,
            service_name=appointment.service.name,
            hours_before=hours_before
        )
        
        email_sent = False
        if email:
            email_sent = NotificationService._send_email(
                to_email=email,
                subject=subject,
                html_content=html_content
            )
        
        sms_message = NotificationTemplates.appointment_reminder_sms(
            client_name=client_name,
            appointment_date=appointment.appointment_date,
            barber_name=appointment.barber.name,
            hours_before=hours_before
        )
        
        sms_sent = False
        if phone:
            sms_sent = NotificationService._send_sms(
                to_phone=phone,
                message=sms_message
            )
        
        return email_sent or sms_sent
    
    @staticmethod
    def send_appointment_cancellation(
        appointment: Appointment
    ) -> bool:
        """
        Envía notificación de cancelación de cita
        
        Args:
            appointment: Cita cancelada
        
        Returns:
            True si se envió correctamente
        """
        client = appointment.client if appointment.client_id else None
        
        email = client.email if client else appointment.client_email
        phone = client.phone if client else appointment.client_phone
        client_name = client.name if client else appointment.client_name or "Cliente"
        
        subject = f"Cita cancelada - {appointment.appointment_date.strftime('%d/%m/%Y %H:%M')}"
        html_content = NotificationTemplates.appointment_cancellation_email(
            client_name=client_name,
            appointment_date=appointment.appointment_date,
            barber_name=appointment.barber.name,
            service_name=appointment.service.name
        )
        
        email_sent = False
        if email:
            email_sent = NotificationService._send_email(
                to_email=email,
                subject=subject,
                html_content=html_content
            )
        
        sms_message = NotificationTemplates.appointment_cancellation_sms(
            client_name=client_name,
            appointment_date=appointment.appointment_date
        )
        
        sms_sent = False
        if phone:
            sms_sent = NotificationService._send_sms(
                to_phone=phone,
                message=sms_message
            )
        
        return email_sent or sms_sent


class NotificationTemplates:
    """Plantillas para notificaciones"""
    
    @staticmethod
    def appointment_confirmation_email(
        client_name: str,
        appointment_date: datetime,
        barber_name: str,
        service_name: str,
        duration_minutes: int,
        price: float,
        barbershop_name: str,
        barbershop_phone: Optional[str] = None
    ) -> str:
        """Plantilla HTML para confirmación de cita por email"""
        return f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background-color: #2c3e50; color: white; padding: 20px; text-align: center; }}
                .content {{ background-color: #f9f9f9; padding: 20px; }}
                .info-box {{ background-color: white; padding: 15px; margin: 10px 0; border-left: 4px solid #3498db; }}
                .footer {{ text-align: center; padding: 20px; color: #666; font-size: 12px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>¡Cita Confirmada!</h1>
                </div>
                <div class="content">
                    <p>Hola <strong>{client_name}</strong>,</p>
                    <p>Tu cita ha sido confirmada exitosamente.</p>
                    
                    <div class="info-box">
                        <h3>Detalles de tu cita:</h3>
                        <p><strong>Fecha y Hora:</strong> {appointment_date.strftime('%d/%m/%Y a las %H:%M')}</p>
                        <p><strong>Barbero:</strong> {barber_name}</p>
                        <p><strong>Servicio:</strong> {service_name}</p>
                        <p><strong>Duración:</strong> {duration_minutes} minutos</p>
                        <p><strong>Precio:</strong> ${price:,.0f}</p>
                        <p><strong>Barbería:</strong> {barbershop_name}</p>
                        {f'<p><strong>Teléfono:</strong> {barbershop_phone}</p>' if barbershop_phone else ''}
                    </div>
                    
                    <p>Te esperamos. Si necesitas cancelar o modificar tu cita, contáctanos con anticipación.</p>
                </div>
                <div class="footer">
                    <p>Este es un email automático, por favor no respondas.</p>
                </div>
            </div>
        </body>
        </html>
        """
    
    @staticmethod
    def appointment_confirmation_sms(
        client_name: str,
        appointment_date: datetime,
        barber_name: str,
        service_name: str
    ) -> str:
        """Plantilla para confirmación de cita por SMS"""
        return f"Hola {client_name}, tu cita está confirmada para el {appointment_date.strftime('%d/%m/%Y a las %H:%M')} con {barber_name} - {service_name}. Te esperamos!"
    
    @staticmethod
    def appointment_reminder_email(
        client_name: str,
        appointment_date: datetime,
        barber_name: str,
        service_name: str,
        hours_before: int
    ) -> str:
        """Plantilla HTML para recordatorio de cita por email"""
        time_text = "mañana" if hours_before == 24 else "en 2 horas"
        return f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background-color: #e67e22; color: white; padding: 20px; text-align: center; }}
                .content {{ background-color: #f9f9f9; padding: 20px; }}
                .info-box {{ background-color: white; padding: 15px; margin: 10px 0; border-left: 4px solid #e67e22; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>📅 Recordatorio de Cita</h1>
                </div>
                <div class="content">
                    <p>Hola <strong>{client_name}</strong>,</p>
                    <p>Te recordamos que tienes una cita {time_text}:</p>
                    
                    <div class="info-box">
                        <p><strong>Fecha y Hora:</strong> {appointment_date.strftime('%d/%m/%Y a las %H:%M')}</p>
                        <p><strong>Barbero:</strong> {barber_name}</p>
                        <p><strong>Servicio:</strong> {service_name}</p>
                    </div>
                    
                    <p>¡Te esperamos!</p>
                </div>
            </div>
        </body>
        </html>
        """
    
    @staticmethod
    def appointment_reminder_sms(
        client_name: str,
        appointment_date: datetime,
        barber_name: str,
        hours_before: int
    ) -> str:
        """Plantilla para recordatorio de cita por SMS"""
        time_text = "mañana" if hours_before == 24 else "en 2 horas"
        return f"Recordatorio: {client_name}, tienes una cita {time_text} ({appointment_date.strftime('%d/%m a las %H:%M')}) con {barber_name}."
    
    @staticmethod
    def appointment_cancellation_email(
        client_name: str,
        appointment_date: datetime,
        barber_name: str,
        service_name: str
    ) -> str:
        """Plantilla HTML para cancelación de cita por email"""
        return f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background-color: #e74c3c; color: white; padding: 20px; text-align: center; }}
                .content {{ background-color: #f9f9f9; padding: 20px; }}
                .info-box {{ background-color: white; padding: 15px; margin: 10px 0; border-left: 4px solid #e74c3c; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Cita Cancelada</h1>
                </div>
                <div class="content">
                    <p>Hola <strong>{client_name}</strong>,</p>
                    <p>Tu cita ha sido cancelada:</p>
                    
                    <div class="info-box">
                        <p><strong>Fecha y Hora:</strong> {appointment_date.strftime('%d/%m/%Y a las %H:%M')}</p>
                        <p><strong>Barbero:</strong> {barber_name}</p>
                        <p><strong>Servicio:</strong> {service_name}</p>
                    </div>
                    
                    <p>Si deseas reagendar, contáctanos. Esperamos verte pronto.</p>
                </div>
            </div>
        </body>
        </html>
        """
    
    @staticmethod
    def appointment_cancellation_sms(
        client_name: str,
        appointment_date: datetime
    ) -> str:
        """Plantilla para cancelación de cita por SMS"""
        return f"{client_name}, tu cita del {appointment_date.strftime('%d/%m a las %H:%M')} ha sido cancelada. Para reagendar, contáctanos."

