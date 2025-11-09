from pydantic import BaseModel, EmailStr
from uuid import UUID
from datetime import datetime
from typing import Optional, Dict, Any, List

class BarberBase(BaseModel):
    name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    specialization: Optional[str] = None
    work_schedule: Optional[Dict[str, Any]] = None
    commission_percentage: Optional[int] = 0


class BarberCreate(BarberBase):
    pass


class BarberUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    specialization: Optional[str] = None
    work_schedule: Optional[Dict[str, Any]] = None
    commission_percentage: Optional[int] = None
    is_active: Optional[bool] = None


class BarberResponse(BarberBase):
    id: UUID
    barbershop_id: UUID
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class BarberWithServices(BarberResponse):
    services: List[Dict[str, Any]] = []

    class Config:
        from_attributes = True

