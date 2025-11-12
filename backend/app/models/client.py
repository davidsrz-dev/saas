from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Boolean, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
from app.core.database import Base


class Client(Base):
    __tablename__ = "clients"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    barbershop_id = Column(UUID(as_uuid=True), ForeignKey("barbershops.id"), nullable=False)
    
    # Información del cliente
    name = Column(String, nullable=False)
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    
    # Información adicional
    notes = Column(Text, nullable=True)  # Notas sobre el cliente
    preferences = Column(Text, nullable=True)  # Preferencias del cliente (JSON o texto)
    
    # Estadísticas
    total_visits = Column(Integer, default=0)  # Total de visitas
    last_visit = Column(DateTime(timezone=True), nullable=True)  # Última visita
    
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relaciones
    barbershop = relationship("BarberShop", back_populates="clients")
    appointments = relationship("Appointment", back_populates="client", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Client {self.name}>"

