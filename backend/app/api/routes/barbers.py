from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from uuid import UUID
from typing import List
from app.core.database import get_db
from app.models.user import User
from app.models.barber import Barber
from app.models.service import Service
from app.schemas.barber import BarberCreate, BarberUpdate, BarberResponse, BarberWithServices
from app.api.dependencies import get_current_user, get_barbershop_for_user

router = APIRouter(prefix="/api/barbers", tags=["barbers"])


@router.post("", response_model=BarberResponse, status_code=status.HTTP_201_CREATED)
async def create_barber(
    barber_data: BarberCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Crear un nuevo barbero"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    new_barber = Barber(
        barbershop_id=barbershop.id,
        name=barber_data.name,
        email=barber_data.email,
        phone=barber_data.phone,
        specialization=barber_data.specialization,
        work_schedule=barber_data.work_schedule,
        commission_percentage=barber_data.commission_percentage or 0
    )
    
    db.add(new_barber)
    db.commit()
    db.refresh(new_barber)
    
    return new_barber


@router.get("", response_model=List[BarberWithServices])
async def get_barbers(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtener todos los barberos de mi barbería con sus servicios"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    barbers = db.query(Barber).options(joinedload(Barber.services)).filter(
        Barber.barbershop_id == barbershop.id
    ).all()
    
    # Serializar manualmente para evitar problemas con relaciones
    from app.schemas.service import ServiceResponse
    
    result = []
    for barber in barbers:
        barber_data = BarberResponse.model_validate(barber).model_dump()
        barber_data["services"] = [ServiceResponse.model_validate(s).model_dump() for s in barber.services]
        result.append(BarberWithServices(**barber_data))
    
    return result


@router.get("/{barber_id}", response_model=BarberWithServices)
async def get_barber(
    barber_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtener un barbero específico con sus servicios"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    barber = db.query(Barber).options(joinedload(Barber.services)).filter(
        Barber.id == barber_id,
        Barber.barbershop_id == barbershop.id
    ).first()
    
    if not barber:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Barbero no encontrado"
        )
    
    # Serializar manualmente para evitar problemas con relaciones
    from app.schemas.service import ServiceResponse
    
    barber_data = BarberResponse.model_validate(barber).model_dump()
    barber_data["services"] = [ServiceResponse.model_validate(s).model_dump() for s in barber.services]
    
    return BarberWithServices(**barber_data)


@router.put("/{barber_id}", response_model=BarberResponse)
async def update_barber(
    barber_id: UUID,
    barber_data: BarberUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Actualizar un barbero"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    barber = db.query(Barber).filter(
        Barber.id == barber_id,
        Barber.barbershop_id == barbershop.id
    ).first()
    
    if not barber:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Barbero no encontrado"
        )
    
    # Actualizar solo los campos proporcionados
    update_data = barber_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(barber, field, value)
    
    db.commit()
    db.refresh(barber)
    
    return barber


@router.delete("/{barber_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_barber(
    barber_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Eliminar un barbero"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    barber = db.query(Barber).filter(
        Barber.id == barber_id,
        Barber.barbershop_id == barbershop.id
    ).first()
    
    if not barber:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Barbero no encontrado"
        )
    
    db.delete(barber)
    db.commit()
    
    return None


@router.post("/{barber_id}/services/{service_id}", response_model=BarberWithServices)
async def assign_service_to_barber(
    barber_id: UUID,
    service_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Asignar un servicio a un barbero"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    # Verificar que el barbero existe y pertenece a la barbería
    barber = db.query(Barber).filter(
        Barber.id == barber_id,
        Barber.barbershop_id == barbershop.id
    ).first()
    
    if not barber:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Barbero no encontrado"
        )
    
    # Verificar que el servicio existe y pertenece a la barbería
    service = db.query(Service).filter(
        Service.id == service_id,
        Service.barbershop_id == barbershop.id
    ).first()
    
    if not service:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Servicio no encontrado"
        )
    
    # Asignar el servicio al barbero (si no está ya asignado)
    if service not in barber.services:
        barber.services.append(service)
        db.commit()
        db.refresh(barber)
        # Forzar carga de servicios
        barber.services  # Esto activa la carga lazy
    
    # Serializar manualmente para evitar problemas con relaciones
    from app.schemas.service import ServiceResponse
    
    barber_data = BarberResponse.model_validate(barber).model_dump()
    barber_data["services"] = [ServiceResponse.model_validate(s).model_dump() for s in barber.services]
    
    return BarberWithServices(**barber_data)


@router.delete("/{barber_id}/services/{service_id}", response_model=BarberWithServices)
async def remove_service_from_barber(
    barber_id: UUID,
    service_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Remover un servicio de un barbero"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    # Verificar que el barbero existe y pertenece a la barbería
    barber = db.query(Barber).filter(
        Barber.id == barber_id,
        Barber.barbershop_id == barbershop.id
    ).first()
    
    if not barber:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Barbero no encontrado"
        )
    
    # Verificar que el servicio existe
    service = db.query(Service).filter(Service.id == service_id).first()
    
    if not service:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Servicio no encontrado"
        )
    
    # Remover el servicio del barbero
    if service in barber.services:
        barber.services.remove(service)
        db.commit()
        db.refresh(barber)
        # Forzar carga de servicios
        barber.services  # Esto activa la carga lazy
    
    # Serializar manualmente para evitar problemas con relaciones
    from app.schemas.service import ServiceResponse
    
    barber_data = BarberResponse.model_validate(barber).model_dump()
    barber_data["services"] = [ServiceResponse.model_validate(s).model_dump() for s in barber.services]
    
    return BarberWithServices(**barber_data)

