from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from uuid import UUID
from typing import List
from app.core.database import get_db
from app.models.user import User
from app.models.barbershop import BarberShop
from app.models.service import Service
from app.schemas.service import ServiceCreate, ServiceUpdate, ServiceResponse, ServiceWithBarbers
from app.api.dependencies import get_current_user

router = APIRouter(prefix="/api/services", tags=["services"])


def get_barbershop_for_user(user: User, db: Session) -> BarberShop:
    """Helper para obtener la barbería del usuario"""
    barbershop = db.query(BarberShop).filter(BarberShop.owner_id == user.id).first()
    if not barbershop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No tienes una barbería registrada. Primero crea una barbería."
        )
    return barbershop


@router.post("", response_model=ServiceResponse, status_code=status.HTTP_201_CREATED)
async def create_service(
    service_data: ServiceCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Crear un nuevo servicio"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    new_service = Service(
        barbershop_id=barbershop.id,
        name=service_data.name,
        description=service_data.description,
        duration_minutes=service_data.duration_minutes,
        price=service_data.price
    )
    
    db.add(new_service)
    db.commit()
    db.refresh(new_service)
    
    return new_service


@router.get("", response_model=List[ServiceResponse])
async def get_services(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtener todos los servicios de mi barbería"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    services = db.query(Service).filter(Service.barbershop_id == barbershop.id).all()
    return services


@router.get("/{service_id}", response_model=ServiceWithBarbers)
async def get_service(
    service_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtener un servicio específico con sus barberos"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    service = db.query(Service).options(joinedload(Service.barbers)).filter(
        Service.id == service_id,
        Service.barbershop_id == barbershop.id
    ).first()
    
    if not service:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Servicio no encontrado"
        )
    
    # Serializar manualmente para evitar problemas con relaciones
    from app.schemas.barber import BarberResponse
    
    service_data = ServiceResponse.model_validate(service).model_dump()
    service_data["barbers"] = [BarberResponse.model_validate(b).model_dump() for b in service.barbers]
    
    return ServiceWithBarbers(**service_data)


@router.put("/{service_id}", response_model=ServiceResponse)
async def update_service(
    service_id: UUID,
    service_data: ServiceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Actualizar un servicio"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    service = db.query(Service).filter(
        Service.id == service_id,
        Service.barbershop_id == barbershop.id
    ).first()
    
    if not service:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Servicio no encontrado"
        )
    
    # Actualizar solo los campos proporcionados
    update_data = service_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(service, field, value)
    
    db.commit()
    db.refresh(service)
    
    return service


@router.delete("/{service_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_service(
    service_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Eliminar un servicio"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    service = db.query(Service).filter(
        Service.id == service_id,
        Service.barbershop_id == barbershop.id
    ).first()
    
    if not service:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Servicio no encontrado"
        )
    
    db.delete(service)
    db.commit()
    
    return None

