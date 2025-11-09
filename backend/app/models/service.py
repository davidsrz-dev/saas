from sqlalchemy import Column, String, Text, Integer, Float, DateTime, ForeignKey, Boolean, Table
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
from app.core.database import Base


# Tabla de asociación muchos a muchos entre Barber y Service
barber_services = Table(
    'barber_services',
    Base.metadata,
    Column('barber_id', UUID(as_uuid=True), ForeignKey('barbers.id'), primary_key=True),
    Column('service_id', UUID(as_uuid=True), ForeignKey('services.id'), primary_key=True),
)


class Service(Base):
    __tablename__ = "services"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    barbershop_id = Column(UUID(as_uuid=True), ForeignKey("barbershops.id"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    duration_minutes = Column(Integer, nullable=False)  # Duración del servicio en minutos
    price = Column(Float, nullable=False)  # Precio del servicio
    
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relaciones
    barbershop = relationship("BarberShop", back_populates="services")
    # Relación muchos a muchos con barberos
    barbers = relationship("Barber", secondary="barber_services", back_populates="services")
    # appointments = relationship("Appointment", back_populates="service", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Service {self.name}>"
