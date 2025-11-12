from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime
from uuid import UUID
from app.models.appointment import AppointmentStatus


class AppointmentBase(BaseModel):
    barber_id: UUID
    service_id: UUID
    appointment_date: datetime
    client_name: Optional[str] = None
    client_phone: Optional[str] = None
    client_email: Optional[EmailStr] = None
    notes: Optional[str] = None


class AppointmentCreate(AppointmentBase):
    client_id: Optional[UUID] = None  # Opcional: puede crear cita sin cliente registrado


class AppointmentUpdate(BaseModel):
    barber_id: Optional[UUID] = None
    service_id: Optional[UUID] = None
    appointment_date: Optional[datetime] = None
    client_id: Optional[UUID] = None
    client_name: Optional[str] = None
    client_phone: Optional[str] = None
    client_email: Optional[EmailStr] = None
    status: Optional[AppointmentStatus] = None
    notes: Optional[str] = None


class AppointmentResponse(BaseModel):
    id: UUID
    barbershop_id: UUID
    barber_id: UUID
    service_id: UUID
    client_id: Optional[UUID] = None
    appointment_date: datetime
    duration_minutes: int
    price: float
    client_name: Optional[str] = None
    client_phone: Optional[str] = None
    client_email: Optional[EmailStr] = None
    status: AppointmentStatus
    notes: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    cancelled_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AppointmentWithRelations(AppointmentResponse):
    """Appointment con información de barbero, servicio y cliente"""
    barber: Dict[str, Any]  # Información del barbero
    service: Dict[str, Any]  # Información del servicio
    client: Optional[Dict[str, Any]] = None  # Información del cliente (si existe)

    @classmethod
    def from_orm_with_relations(cls, appointment):
        """Crea una instancia desde un objeto ORM con relaciones cargadas"""
        from app.schemas.barber import BarberResponse
        from app.schemas.service import ServiceResponse
        from app.schemas.client import ClientResponse
        
        appointment_data = AppointmentResponse.model_validate(appointment).model_dump()
        
        # Serializar relaciones
        appointment_data["barber"] = BarberResponse.model_validate(appointment.barber).model_dump()
        appointment_data["service"] = ServiceResponse.model_validate(appointment.service).model_dump()
        
        if appointment.client:
            appointment_data["client"] = ClientResponse.model_validate(appointment.client).model_dump()
        else:
            appointment_data["client"] = None
        
        return cls(**appointment_data)


class AvailabilityRequest(BaseModel):
    """Request para verificar disponibilidad"""
    barber_id: UUID
    service_id: UUID
    date: datetime  # Fecha y hora deseada


class AvailabilityResponse(BaseModel):
    """Response con disponibilidad de un barbero"""
    barber_id: UUID
    date: datetime
    is_available: bool
    available_slots: List[datetime]  # Horarios disponibles en el día
    reason: Optional[str] = None  # Razón si no está disponible

