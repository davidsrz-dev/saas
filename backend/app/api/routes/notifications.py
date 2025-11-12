from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List
from datetime import datetime, timedelta
from uuid import UUID

from app.core.database import get_db
from app.api.dependencies import get_current_user, get_barbershop_for_user
from app.models import User, Appointment, AppointmentStatus
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


@router.post("/appointments/{appointment_id}/send-reminder")
async def send_appointment_reminder(
    appointment_id: UUID,
    hours_before: int = 24,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Enviar recordatorio de cita manualmente"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    appointment = db.query(Appointment).options(
        joinedload(Appointment.barber),
        joinedload(Appointment.service),
        joinedload(Appointment.barbershop),
        joinedload(Appointment.client)
    ).filter(
        Appointment.id == appointment_id,
        Appointment.barbershop_id == barbershop.id,
        Appointment.status.in_([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED])
    ).first()
    
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cita no encontrada o no está en estado válido para enviar recordatorio"
        )
    
    try:
        result = NotificationService.send_appointment_reminder(appointment, hours_before)
        return {
            "success": result,
            "message": "Recordatorio enviado exitosamente" if result else "Error al enviar recordatorio"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al enviar recordatorio: {str(e)}"
        )


@router.post("/appointments/send-reminders")
async def send_all_reminders(
    hours_before: int = 24,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Enviar recordatorios a todas las citas que cumplen con el criterio
    (por ejemplo, citas que están en 24 horas)
    """
    barbershop = get_barbershop_for_user(current_user, db)
    
    # Calcular rango de fechas para citas que están en X horas
    now = datetime.utcnow()
    target_time = now + timedelta(hours=hours_before)
    time_range_start = target_time - timedelta(hours=1)  # Ventana de 1 hora
    time_range_end = target_time + timedelta(hours=1)
    
    appointments = db.query(Appointment).options(
        joinedload(Appointment.barber),
        joinedload(Appointment.service),
        joinedload(Appointment.barbershop),
        joinedload(Appointment.client)
    ).filter(
        Appointment.barbershop_id == barbershop.id,
        Appointment.status.in_([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]),
        Appointment.appointment_date >= time_range_start,
        Appointment.appointment_date <= time_range_end
    ).all()
    
    results = []
    for appointment in appointments:
        try:
            result = NotificationService.send_appointment_reminder(appointment, hours_before)
            results.append({
                "appointment_id": str(appointment.id),
                "success": result
            })
        except Exception as e:
            results.append({
                "appointment_id": str(appointment.id),
                "success": False,
                "error": str(e)
            })
    
    return {
        "total": len(appointments),
        "sent": sum(1 for r in results if r["success"]),
        "failed": sum(1 for r in results if not r["success"]),
        "results": results
    }

