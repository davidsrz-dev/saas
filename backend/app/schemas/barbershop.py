from pydantic import BaseModel
from uuid import UUID
from datetime import datetime
from typing import Optional, Dict, Any
from app.models.barbershop import SubscriptionPlan


class BarberShopBase(BaseModel):
    name: str
    description: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    country: str = "Colombia"


class BarberShopCreate(BarberShopBase):
    opening_hours: Optional[Dict[str, Any]] = None


class BarberShopUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = None
    opening_hours: Optional[Dict[str, Any]] = None


class BarberShopResponse(BarberShopBase):
    id: UUID
    owner_id: UUID
    opening_hours: Optional[Dict[str, Any]] = None
    subscription_plan: SubscriptionPlan
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

