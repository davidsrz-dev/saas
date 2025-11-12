"""
Servicio para gestionar reservas/citas
"""
from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_, or_, desc
from app.models import Appointment, AppointmentStatus, Barber, Service, Client, BarberShop
from app.schemas.appointment import AppointmentCreate, AppointmentUpdate
from app.services.availability_service import check_barber_availability
from app.services.notification_service import NotificationService


def create_appointment(
    db: Session,
    appointment_data: AppointmentCreate,
    barbershop_id: str
) -> Appointment:
    """
    Crea una nueva cita/reserva
    
    Args:
        db: Sesión de base de datos
        appointment_data: Datos de la cita
        barbershop_id: ID de la barbería
    
    Returns:
        Appointment creada
    
    Raises:
        ValueError: Si hay conflictos o datos inválidos
    """
    # Verificar que el barbero y servicio pertenezcan a la barbería
    barber = db.query(Barber).filter(
        Barber.id == appointment_data.barber_id,
        Barber.barbershop_id == barbershop_id,
        Barber.is_active == True
    ).first()
    
    if not barber:
        raise ValueError("Barbero no encontrado o inactivo")
    
    service = db.query(Service).filter(
        Service.id == appointment_data.service_id,
        Service.barbershop_id == barbershop_id,
        Service.is_active == True
    ).first()
    
    if not service:
        raise ValueError("Servicio no encontrado o inactivo")
    
    # Todos los barberos pueden ofrecer todos los servicios
    # Verificar disponibilidad
    if not check_barber_availability(
        db=db,
        barber_id=str(appointment_data.barber_id),
        appointment_date=appointment_data.appointment_date,
        duration_minutes=service.duration_minutes
    ):
        raise ValueError("El barbero no está disponible en ese horario")
    
    # Si se proporciona client_id, verificar que existe
    client = None
    if appointment_data.client_id:
        client = db.query(Client).filter(
            Client.id == appointment_data.client_id,
            Client.barbershop_id == barbershop_id
        ).first()
        
        if not client:
            raise ValueError("Cliente no encontrado")
    
    # Crear la cita
    appointment = Appointment(
        barbershop_id=barbershop_id,
        barber_id=appointment_data.barber_id,
        service_id=appointment_data.service_id,
        client_id=appointment_data.client_id,
        appointment_date=appointment_data.appointment_date,
        duration_minutes=service.duration_minutes,
        price=service.price,
        client_name=appointment_data.client_name,
        client_phone=appointment_data.client_phone,
        client_email=appointment_data.client_email,
        notes=appointment_data.notes,
        status=AppointmentStatus.PENDING
    )
    
    db.add(appointment)
    db.commit()
    db.refresh(appointment)
    
    # Cargar relaciones para notificación
    appointment = db.query(Appointment).options(
        joinedload(Appointment.barber),
        joinedload(Appointment.service),
        joinedload(Appointment.barbershop),
        joinedload(Appointment.client)
    ).filter(Appointment.id == appointment.id).first()
    
    # Enviar notificación de confirmación
    try:
        NotificationService.send_appointment_confirmation(appointment, client)
    except Exception as e:
        print(f"Error enviando notificación de confirmación: {e}")
        # No fallar la creación de la cita si falla la notificación
    
    return appointment


def update_appointment(
    db: Session,
    appointment_id: str,
    appointment_data: AppointmentUpdate,
    barbershop_id: str
) -> Appointment:
    """
    Actualiza una cita existente
    
    Args:
        db: Sesión de base de datos
        appointment_id: ID de la cita
        appointment_data: Datos a actualizar
        barbershop_id: ID de la barbería
    
    Returns:
        Appointment actualizada
    
    Raises:
        ValueError: Si hay conflictos o datos inválidos
    """
    appointment = db.query(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.barbershop_id == barbershop_id
    ).first()
    
    if not appointment:
        raise ValueError("Cita no encontrada")
    
    # Si se está cambiando el barbero o la fecha, verificar disponibilidad
    if appointment_data.barber_id or appointment_data.appointment_date:
        new_barber_id = appointment_data.barber_id or appointment.barber_id
        new_date = appointment_data.appointment_date or appointment.appointment_date
        
        # Obtener duración del servicio
        if appointment_data.service_id:
            service = db.query(Service).filter(Service.id == appointment_data.service_id).first()
            duration = service.duration_minutes if service else appointment.duration_minutes
        else:
            duration = appointment.duration_minutes
        
        if not check_barber_availability(
            db=db,
            barber_id=str(new_barber_id),
            appointment_date=new_date,
            duration_minutes=duration,
            exclude_appointment_id=str(appointment_id)
        ):
            raise ValueError("El barbero no está disponible en ese horario")
    
    # Actualizar campos
    if appointment_data.barber_id:
        appointment.barber_id = appointment_data.barber_id
    if appointment_data.service_id:
        service = db.query(Service).filter(Service.id == appointment_data.service_id).first()
        if service:
            appointment.service_id = appointment_data.service_id
            appointment.duration_minutes = service.duration_minutes
            appointment.price = service.price
    if appointment_data.appointment_date:
        appointment.appointment_date = appointment_data.appointment_date
    if appointment_data.client_id is not None:
        appointment.client_id = appointment_data.client_id
    if appointment_data.client_name is not None:
        appointment.client_name = appointment_data.client_name
    if appointment_data.client_phone is not None:
        appointment.client_phone = appointment_data.client_phone
    if appointment_data.client_email is not None:
        appointment.client_email = appointment_data.client_email
    if appointment_data.status:
        appointment.status = appointment_data.status
        if appointment_data.status == AppointmentStatus.COMPLETED:
            appointment.completed_at = datetime.utcnow()
        elif appointment_data.status == AppointmentStatus.CANCELLED:
            appointment.cancelled_at = datetime.utcnow()
    if appointment_data.notes is not None:
        appointment.notes = appointment_data.notes
    
    db.commit()
    db.refresh(appointment)
    
    return appointment


def cancel_appointment(
    db: Session,
    appointment_id: str,
    barbershop_id: str
) -> Appointment:
    """
    Cancela una cita
    
    Args:
        db: Sesión de base de datos
        appointment_id: ID de la cita
        barbershop_id: ID de la barbería
    
    Returns:
        Appointment cancelada
    
    Raises:
        ValueError: Si la cita no existe o ya está cancelada
    """
    appointment = db.query(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.barbershop_id == barbershop_id
    ).first()
    
    if not appointment:
        raise ValueError("Cita no encontrada")
    
    if appointment.status == AppointmentStatus.CANCELLED:
        raise ValueError("La cita ya está cancelada")
    
    appointment.status = AppointmentStatus.CANCELLED
    appointment.cancelled_at = datetime.utcnow()
    
    db.commit()
    db.refresh(appointment)
    
    # Cargar relaciones para notificación
    appointment = db.query(Appointment).options(
        joinedload(Appointment.barber),
        joinedload(Appointment.service),
        joinedload(Appointment.barbershop),
        joinedload(Appointment.client)
    ).filter(Appointment.id == appointment.id).first()
    
    # Enviar notificación de cancelación
    try:
        NotificationService.send_appointment_cancellation(appointment)
    except Exception as e:
        print(f"Error enviando notificación de cancelación: {e}")
        # No fallar la cancelación si falla la notificación
    
    return appointment


def complete_appointment(
    db: Session,
    appointment_id: str,
    barbershop_id: str
) -> Appointment:
    """
    Marca una cita como completada
    
    Args:
        db: Sesión de base de datos
        appointment_id: ID de la cita
        barbershop_id: ID de la barbería
    
    Returns:
        Appointment completada
    
    Raises:
        ValueError: Si la cita no existe o ya está completada
    """
    appointment = db.query(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.barbershop_id == barbershop_id
    ).first()
    
    if not appointment:
        raise ValueError("Cita no encontrada")
    
    if appointment.status == AppointmentStatus.COMPLETED:
        raise ValueError("La cita ya está completada")
    
    appointment.status = AppointmentStatus.COMPLETED
    appointment.completed_at = datetime.utcnow()
    
    # Si hay un cliente asociado, actualizar estadísticas
    if appointment.client_id:
        client = db.query(Client).filter(Client.id == appointment.client_id).first()
        if client:
            client.total_visits += 1
            client.last_visit = datetime.utcnow()
    
    db.commit()
    db.refresh(appointment)
    
    # Cargar relaciones (aunque no enviamos notificación de completado, puede ser útil para otras cosas)
    appointment = db.query(Appointment).options(
        joinedload(Appointment.barber),
        joinedload(Appointment.service),
        joinedload(Appointment.barbershop),
        joinedload(Appointment.client)
    ).filter(Appointment.id == appointment.id).first()
    
    return appointment

