from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Boolean, Enum as SQLEnum, Integer, Float
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
import enum
from app.core.database import Base


class AppointmentStatus(str, enum.Enum):
    """Estados de una cita/reserva"""
    PENDING = "pending"  # Pendiente/Confirmada
    CONFIRMED = "confirmed"  # Confirmada
    COMPLETED = "completed"  # Completada
    CANCELLED = "cancelled"  # Cancelada
    NO_SHOW = "no_show"  # No se presentó


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    barbershop_id = Column(UUID(as_uuid=True), ForeignKey("barbershops.id"), nullable=False)
    barber_id = Column(UUID(as_uuid=True), ForeignKey("barbers.id"), nullable=False)
    service_id = Column(UUID(as_uuid=True), ForeignKey("services.id"), nullable=False)
    client_id = Column(UUID(as_uuid=True), ForeignKey("clients.id"), nullable=True)  # Opcional para reservas sin cliente registrado
    
    # Información de la cita
    appointment_date = Column(DateTime(timezone=True), nullable=False)  # Fecha y hora de la cita
    duration_minutes = Column(Integer, nullable=False)  # Duración en minutos (puede venir del servicio)
    price = Column(Float, nullable=False)  # Precio (puede venir del servicio)
    
    # Información del cliente (si no está registrado)
    client_name = Column(String, nullable=True)  # Nombre del cliente si no está registrado
    client_phone = Column(String, nullable=True)  # Teléfono del cliente si no está registrado
    client_email = Column(String, nullable=True)  # Email del cliente si no está registrado
    
    # Estado y notas
    status = Column(SQLEnum(AppointmentStatus), default=AppointmentStatus.PENDING)
    notes = Column(Text, nullable=True)  # Notas adicionales sobre la cita
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    cancelled_at = Column(DateTime(timezone=True), nullable=True)  # Fecha de cancelación
    completed_at = Column(DateTime(timezone=True), nullable=True)  # Fecha de completación

    # Relaciones
    barbershop = relationship("BarberShop", back_populates="appointments")
    barber = relationship("Barber", back_populates="appointments")
    service = relationship("Service", back_populates="appointments")
    client = relationship("Client", back_populates="appointments")

    def __repr__(self):
        return f"<Appointment {self.appointment_date} - {self.client_name or 'Sin cliente'}>"

