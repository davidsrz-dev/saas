"""
Servicio para verificar disponibilidad de barberos
"""
from datetime import datetime, timedelta
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from app.models import Barber, Service, Appointment, AppointmentStatus
from app.schemas.appointment import AvailabilityResponse


def get_available_slots(
    db: Session,
    barber_id: str,
    service_id: str,
    date: datetime,
    barbershop_id: str
) -> AvailabilityResponse:
    """
    Obtiene los horarios disponibles para un barbero en una fecha específica
    
    Args:
        db: Sesión de base de datos
        barber_id: ID del barbero
        service_id: ID del servicio
        date: Fecha para verificar disponibilidad
        barbershop_id: ID de la barbería
    
    Returns:
        AvailabilityResponse con los horarios disponibles
    """
    # Obtener barbero y servicio
    barber = db.query(Barber).filter(
        Barber.id == barber_id,
        Barber.barbershop_id == barbershop_id,
        Barber.is_active == True
    ).first()
    
    if not barber:
        return AvailabilityResponse(
            barber_id=barber_id,
            date=date,
            is_available=False,
            available_slots=[],
            reason="Barbero no encontrado o inactivo"
        )
    
    service = db.query(Service).filter(
        Service.id == service_id,
        Service.barbershop_id == barbershop_id,
        Service.is_active == True
    ).first()
    
    if not service:
        return AvailabilityResponse(
            barber_id=barber_id,
            date=date,
            is_available=False,
            available_slots=[],
            reason="Servicio no encontrado o inactivo"
        )
    
    # Verificar que el barbero ofrezca este servicio
    if service not in barber.services:
        return AvailabilityResponse(
            barber_id=barber_id,
            date=date,
            is_available=False,
            available_slots=[],
            reason="El barbero no ofrece este servicio"
        )
    
    # Obtener horarios de trabajo del barbero
    work_schedule = barber.work_schedule or {}
    day_name = date.strftime("%A").lower()  # "monday", "tuesday", etc.
    
    # Si no tiene horario configurado para ese día, usar horario por defecto (9:00 - 18:00)
    day_schedule = work_schedule.get(day_name, {"start": "09:00", "end": "18:00"})
    
    start_time = datetime.strptime(day_schedule.get("start", "09:00"), "%H:%M").time()
    end_time = datetime.strptime(day_schedule.get("end", "18:00"), "%H:%M").time()
    
    # Crear datetime de inicio y fin del día
    day_start = datetime.combine(date.date(), start_time)
    day_end = datetime.combine(date.date(), end_time)
    
    # Obtener todas las citas del barbero en ese día (excepto canceladas)
    appointments = db.query(Appointment).filter(
        Appointment.barber_id == barber_id,
        Appointment.appointment_date >= day_start,
        Appointment.appointment_date < day_end,
        Appointment.status != AppointmentStatus.CANCELLED
    ).order_by(Appointment.appointment_date).all()
    
    # Generar slots disponibles (cada 30 minutos)
    slot_duration = timedelta(minutes=30)
    service_duration = timedelta(minutes=service.duration_minutes)
    
    available_slots = []
    current_slot = day_start
    
    while current_slot + service_duration <= day_end:
        # Verificar si este slot está disponible
        slot_end = current_slot + service_duration
        
        # Verificar si hay conflicto con alguna cita existente
        is_conflict = False
        for appointment in appointments:
            appointment_end = appointment.appointment_date + timedelta(minutes=appointment.duration_minutes)
            
            # Verificar solapamiento
            if not (slot_end <= appointment.appointment_date or current_slot >= appointment_end):
                is_conflict = True
                break
        
        if not is_conflict:
            available_slots.append(current_slot)
        
        current_slot += slot_duration
    
    return AvailabilityResponse(
        barber_id=barber_id,
        date=date,
        is_available=len(available_slots) > 0,
        available_slots=available_slots,
        reason=None if len(available_slots) > 0 else "No hay horarios disponibles en este día"
    )


def check_barber_availability(
    db: Session,
    barber_id: str,
    appointment_date: datetime,
    duration_minutes: int,
    exclude_appointment_id: Optional[str] = None
) -> bool:
    """
    Verifica si un barbero está disponible en un horario específico
    
    Args:
        db: Sesión de base de datos
        barber_id: ID del barbero
        appointment_date: Fecha y hora de la cita
        duration_minutes: Duración de la cita en minutos
        exclude_appointment_id: ID de cita a excluir (para actualizaciones)
    
    Returns:
        True si está disponible, False si no
    """
    appointment_end = appointment_date + timedelta(minutes=duration_minutes)
    
    # Obtener todas las citas del barbero que no estén canceladas
    # y que puedan solaparse con el horario solicitado
    # Buscamos citas que empiecen antes del final de la nueva cita
    # y terminen después del inicio de la nueva cita
    query = db.query(Appointment).filter(
        Appointment.barber_id == barber_id,
        Appointment.status != AppointmentStatus.CANCELLED,
        Appointment.appointment_date < appointment_end
    )
    
    # Excluir la cita actual si se está actualizando
    if exclude_appointment_id:
        query = query.filter(Appointment.id != exclude_appointment_id)
    
    # Obtener todas las citas potencialmente conflictivas
    potential_conflicts = query.all()
    
    # Verificar conflictos en Python (porque necesitamos calcular appointment_end para cada cita)
    for appointment in potential_conflicts:
        existing_end = appointment.appointment_date + timedelta(minutes=appointment.duration_minutes)
        
        # Hay conflicto si las citas se solapan
        # La cita existente empieza antes del final de la nueva y termina después del inicio de la nueva
        if existing_end > appointment_date:
            return False
    
    return True

