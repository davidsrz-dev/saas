from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.core.database import get_db
from app.api.dependencies import get_current_user, get_barbershop_for_user
from app.models import User, Client
from app.schemas.client import ClientCreate, ClientUpdate, ClientResponse

router = APIRouter(prefix="/api/clients", tags=["clients"])


@router.post("", response_model=ClientResponse, status_code=status.HTTP_201_CREATED)
async def create_client(
    client_data: ClientCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Crear un nuevo cliente"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    # Verificar si ya existe un cliente con el mismo email o teléfono
    if client_data.email:
        existing = db.query(Client).filter(
            Client.barbershop_id == barbershop.id,
            Client.email == client_data.email
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ya existe un cliente con este email"
            )
    
    if client_data.phone:
        existing = db.query(Client).filter(
            Client.barbershop_id == barbershop.id,
            Client.phone == client_data.phone
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ya existe un cliente con este teléfono"
            )
    
    client = Client(
        barbershop_id=barbershop.id,
        **client_data.model_dump()
    )
    
    db.add(client)
    db.commit()
    db.refresh(client)
    
    return client


@router.get("", response_model=List[ClientResponse])
async def get_clients(
    skip: int = 0,
    limit: int = 100,
    search: str = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtener lista de clientes"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    query = db.query(Client).filter(Client.barbershop_id == barbershop.id)
    
    # Búsqueda por nombre, email o teléfono
    if search:
        query = query.filter(
            (Client.name.ilike(f"%{search}%")) |
            (Client.email.ilike(f"%{search}%")) |
            (Client.phone.ilike(f"%{search}%"))
        )
    
    clients = query.order_by(Client.name).offset(skip).limit(limit).all()
    
    return clients


@router.get("/{client_id}", response_model=ClientResponse)
async def get_client(
    client_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtener un cliente específico"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    client = db.query(Client).filter(
        Client.id == client_id,
        Client.barbershop_id == barbershop.id
    ).first()
    
    if not client:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cliente no encontrado"
        )
    
    return client


@router.put("/{client_id}", response_model=ClientResponse)
async def update_client(
    client_id: UUID,
    client_data: ClientUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Actualizar un cliente"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    client = db.query(Client).filter(
        Client.id == client_id,
        Client.barbershop_id == barbershop.id
    ).first()
    
    if not client:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cliente no encontrado"
        )
    
    # Actualizar campos
    update_data = client_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(client, field, value)
    
    db.commit()
    db.refresh(client)
    
    return client


@router.delete("/{client_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_client(
    client_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Eliminar un cliente"""
    barbershop = get_barbershop_for_user(current_user, db)
    
    client = db.query(Client).filter(
        Client.id == client_id,
        Client.barbershop_id == barbershop.id
    ).first()
    
    if not client:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cliente no encontrado"
        )
    
    db.delete(client)
    db.commit()
    
    return None

