import api from './api';

export interface Barber {
  id: string;
  barbershop_id: string;
  name: string;
  email?: string;
  phone?: string;
  specialization?: string;
  work_schedule?: Record<string, any>;
  commission_percentage?: number;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  services?: Array<{ id: string; name: string; description?: string; duration_minutes?: number; price?: number }>;
}

export interface BarberCreate {
  name: string;
  email?: string;
  phone?: string;
  specialization?: string;
  work_schedule?: Record<string, any>;
  commission_percentage?: number;
}

export const barbersService = {
  async getAll() {
    const response = await api.get('/api/barbers');
    return response.data;
  },

  async getById(id: string) {
    const response = await api.get(`/api/barbers/${id}`);
    return response.data;
  },

  async create(data: BarberCreate) {
    const response = await api.post('/api/barbers', data);
    return response.data;
  },

  async update(id: string, data: Partial<BarberCreate>) {
    const response = await api.put(`/api/barbers/${id}`, data);
    return response.data;
  },

  async delete(id: string) {
    await api.delete(`/api/barbers/${id}`);
  },

  async assignService(barberId: string, serviceId: string) {
    const response = await api.post(
      `/api/barbers/${barberId}/services/${serviceId}`
    );
    return response.data;
  },

  async removeService(barberId: string, serviceId: string) {
    const response = await api.delete(
      `/api/barbers/${barberId}/services/${serviceId}`
    );
    return response.data;
  },
};

