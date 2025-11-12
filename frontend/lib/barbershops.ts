import api from './api';

export interface BarberShop {
  id: string;
  owner_id: string;
  name: string;
  description?: string;
  phone?: string;
  address?: string;
  city?: string;
  country: string;
  opening_hours?: Record<string, any>;
  subscription_plan: 'free' | 'basic' | 'premium';
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface BarberShopCreate {
  name: string;
  description?: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  opening_hours?: Record<string, any>;
}

export const barbershopsService = {
  async getCurrent() {
    const response = await api.get('/api/barbershops/me');
    return response.data;
  },

  async create(data: BarberShopCreate) {
    const response = await api.post('/api/barbershops', data);
    return response.data;
  },

  async update(data: Partial<BarberShopCreate>) {
    const response = await api.put('/api/barbershops/me', data);
    return response.data;
  },
};

