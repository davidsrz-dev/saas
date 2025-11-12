from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID
from app.core.database import get_db
from app.models.user import User
from app.models.barbershop import BarberShop
from app.schemas.barbershop import BarberShopCreate, BarberShopUpdate, BarberShopResponse
from app.api.dependencies import get_current_user

router = APIRouter(prefix="/api/barbershops", tags=["barbershops"])


@router.post("", response_model=BarberShopResponse, status_code=status.HTTP_201_CREATED)
async def create_barbershop(
    barbershop_data: BarberShopCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Crear un perfil de barbería"""
    # Verificar si el usuario ya tiene una barbería
    existing_barbershop = db.query(BarberShop).filter(BarberShop.owner_id == current_user.id).first()
    if existing_barbershop:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ya tienes una barbería registrada"
        )
    
    # Crear nueva barbería
    new_barbershop = BarberShop(
        owner_id=current_user.id,
        name=barbershop_data.name,
        description=barbershop_data.description,
        phone=barbershop_data.phone,
        address=barbershop_data.address,
        city=barbershop_data.city,
        country=barbershop_data.country,
        opening_hours=barbershop_data.opening_hours
    )
    
    db.add(new_barbershop)
    db.commit()
    db.refresh(new_barbershop)
    
    return new_barbershop


@router.get("/me", response_model=BarberShopResponse)
async def get_my_barbershop(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtener el perfil de barbería del usuario actual"""
    barbershop = db.query(BarberShop).filter(BarberShop.owner_id == current_user.id).first()
    
    if not barbershop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No tienes una barbería registrada"
        )
    
    return barbershop


@router.put("/me", response_model=BarberShopResponse)
async def update_my_barbershop(
    barbershop_data: BarberShopUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Actualizar el perfil de barbería del usuario actual"""
    barbershop = db.query(BarberShop).filter(BarberShop.owner_id == current_user.id).first()
    
    if not barbershop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No tienes una barbería registrada"
        )
    
    # Actualizar solo los campos proporcionados
    update_data = barbershop_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(barbershop, field, value)
    
    db.commit()
    db.refresh(barbershop)
    
    return barbershop


@router.get("/{barbershop_id}", response_model=BarberShopResponse)
async def get_barbershop(barbershop_id: UUID, db: Session = Depends(get_db)):
    """Obtener información de una barbería (público)"""
    barbershop = db.query(BarberShop).filter(BarberShop.id == barbershop_id).first()
    
    if not barbershop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Barbería no encontrada"
        )
    
    if not barbershop.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Barbería no disponible"
        )
    
    return barbershop

