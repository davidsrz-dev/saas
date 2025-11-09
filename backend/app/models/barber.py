from sqlalchemy import Column, String, Text, JSON, DateTime, ForeignKey, Boolean, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
from app.core.database import Base


class Barber(Base):
    __tablename__ = "barbers"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    barbershop_id = Column(UUID(as_uuid=True), ForeignKey("barbershops.id"), nullable=False)
    name = Column(String, nullable=False)
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    specialization = Column(Text, nullable=True)  # Especialización del barbero
    
    # Horarios de trabajo (JSON: {"monday": {"start": "09:00", "end": "18:00"}, ...})
    work_schedule = Column(JSON, nullable=True)
    
    # Comisión (opcional, porcentaje)
    commission_percentage = Column(Integer, nullable=True, default=0)
    
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relaciones
    barbershop = relationship("BarberShop", back_populates="barbers")
    # Relación muchos a muchos con servicios (la tabla barber_services está definida en service.py)
    services = relationship("Service", secondary="barber_services", back_populates="barbers")
    # appointments = relationship("Appointment", back_populates="barber", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Barber {self.name}>"

