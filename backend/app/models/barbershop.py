from sqlalchemy import Column, String, Text, JSON, DateTime, ForeignKey, Boolean, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
import enum
from app.core.database import Base


class SubscriptionPlan(str, enum.Enum):
    FREE = "free"
    BASIC = "basic"
    PREMIUM = "premium"


class BarberShop(Base):
    __tablename__ = "barbershops"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), unique=True, nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    phone = Column(String, nullable=True)
    address = Column(Text, nullable=True)
    city = Column(String, nullable=True)
    country = Column(String, default="Colombia")
    
    # Horarios de atención (JSON: {"monday": {"open": "09:00", "close": "18:00"}, ...})
    opening_hours = Column(JSON, nullable=True)
    
    # Plan de suscripción
    subscription_plan = Column(SQLEnum(SubscriptionPlan), default=SubscriptionPlan.FREE)
    subscription_start_date = Column(DateTime(timezone=True), nullable=True)
    subscription_end_date = Column(DateTime(timezone=True), nullable=True)
    
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relaciones
    owner = relationship("User", back_populates="barbershop")
    barbers = relationship("Barber", back_populates="barbershop", cascade="all, delete-orphan")
    services = relationship("Service", back_populates="barbershop", cascade="all, delete-orphan")
    clients = relationship("Client", back_populates="barbershop", cascade="all, delete-orphan")
    appointments = relationship("Appointment", back_populates="barbershop", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<BarberShop {self.name}>"

