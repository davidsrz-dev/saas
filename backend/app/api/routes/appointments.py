from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from uuid import UUID
from datetime import datetime

from app.core.database import get_db
from app.api.dependencies import get_current_user, get_barbershop_for_user
from app.models import User, Appointment, AppointmentStatus
from app.schemas.appointment import (
    AppointmentCreate,
    AppointmentUpdate,
    AppointmentResponse,
    AppointmentWithRelations,
    AvailabilityRequest,
    AvailabilityResponse
)
from app.services.appointment_service import (
    create_appointment,
    update_appointment,
    cancel_appointment,
    complete_appointment
)
from app.services.availability_service import get_available_slots

router = APIRouter(prefix="/api/appointments", tags=["appointments"])


@router.post("", response_model=AppointmentWithRelations, status_code=status.HTTP_201_CREATED)
async def create_appointment_endpoint(
    appointment_data: AppointmentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Crear una nueva cita/reserva"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    try:
        appointment = create_appointment(
            db=db,
            appointment_data=appointment_data,
            barbershop_id=str(barbershop.id)
        )
        
        # Cargar relaciones
        appointment = db.query(Appointment).options(
            joinedload(Appointment.barber),
            joinedload(Appointment.service),
            joinedload(Appointment.client)
        ).filter(Appointment.id == appointment.id).first()
        
        return AppointmentWithRelations.from_orm_with_relations(appointment)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("", response_model=List[AppointmentWithRelations])
async def get_appointments(
    skip: int = 0,
    limit: int = 100,
    barber_id: Optional[UUID] = None,
    status: Optional[AppointmentStatus] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtener lista de citas/reservas"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    query = db.query(Appointment).options(
        joinedload(Appointment.barber),
        joinedload(Appointment.service),
        joinedload(Appointment.client)
    ).filter(Appointment.barbershop_id == barbershop.id)
    
    # Filtros opcionales
    if barber_id:
        query = query.filter(Appointment.barber_id == barber_id)
    if status:
        query = query.filter(Appointment.status == status)
    if start_date:
        query = query.filter(Appointment.appointment_date >= start_date)
    if end_date:
        query = query.filter(Appointment.appointment_date <= end_date)
    
    appointments = query.order_by(Appointment.appointment_date).offset(skip).limit(limit).all()
    
    return [AppointmentWithRelations.from_orm_with_relations(apt) for apt in appointments]


@router.get("/{appointment_id}", response_model=AppointmentWithRelations)
async def get_appointment(
    appointment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtener una cita específica"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    appointment = db.query(Appointment).options(
        joinedload(Appointment.barber),
        joinedload(Appointment.service),
        joinedload(Appointment.client)
    ).filter(
        Appointment.id == appointment_id,
        Appointment.barbershop_id == barbershop.id
    ).first()
    
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cita no encontrada"
        )
    
    return AppointmentWithRelations.from_orm_with_relations(appointment)


@router.put("/{appointment_id}", response_model=AppointmentWithRelations)
async def update_appointment_endpoint(
    appointment_id: UUID,
    appointment_data: AppointmentUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Actualizar una cita"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    try:
        appointment = update_appointment(
            db=db,
            appointment_id=str(appointment_id),
            appointment_data=appointment_data,
            barbershop_id=str(barbershop.id)
        )
        
        # Cargar relaciones
        appointment = db.query(Appointment).options(
            joinedload(Appointment.barber),
            joinedload(Appointment.service),
            joinedload(Appointment.client)
        ).filter(Appointment.id == appointment.id).first()
        
        return AppointmentWithRelations.from_orm_with_relations(appointment)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/{appointment_id}/cancel", response_model=AppointmentWithRelations)
async def cancel_appointment_endpoint(
    appointment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Cancelar una cita"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    try:
        appointment = cancel_appointment(
            db=db,
            appointment_id=str(appointment_id),
            barbershop_id=str(barbershop.id)
        )
        
        # Cargar relaciones
        appointment = db.query(Appointment).options(
            joinedload(Appointment.barber),
            joinedload(Appointment.service),
            joinedload(Appointment.client)
        ).filter(Appointment.id == appointment.id).first()
        
        return AppointmentWithRelations.from_orm_with_relations(appointment)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("/{appointment_id}/complete", response_model=AppointmentWithRelations)
async def complete_appointment_endpoint(
    appointment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Marcar una cita como completada"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    try:
        appointment = complete_appointment(
            db=db,
            appointment_id=str(appointment_id),
            barbershop_id=str(barbershop.id)
        )
        
        # Cargar relaciones
        appointment = db.query(Appointment).options(
            joinedload(Appointment.barber),
            joinedload(Appointment.service),
            joinedload(Appointment.client)
        ).filter(Appointment.id == appointment.id).first()
        
        return AppointmentWithRelations.from_orm_with_relations(appointment)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("/availability", response_model=AvailabilityResponse)
async def check_availability(
    availability_request: AvailabilityRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Verificar disponibilidad de un barbero para un servicio en una fecha"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    availability = get_available_slots(
        db=db,
        barber_id=str(availability_request.barber_id),
        service_id=str(availability_request.service_id),
        date=availability_request.date,
        barbershop_id=str(barbershop.id)
    )
    
    return availability

