import api from './api';

export interface Service {
  id: string;
  barbershop_id: string;
  name: string;
  description?: string;
  duration_minutes: number;
  price: number;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  barbers?: Array<{ id: string; name: string }>;
}

export interface ServiceCreate {
  name: string;
  description?: string;
  duration_minutes: number;
  price: number;
}

export const servicesService = {
  async getAll() {
    const response = await api.get('/api/services');
    return response.data;
  },

  async getById(id: string) {
    const response = await api.get(`/api/services/${id}`);
    return response.data;
  },

  async create(data: ServiceCreate) {
    const response = await api.post('/api/services', data);
    return response.data;
  },

  async update(id: string, data: Partial<ServiceCreate>) {
    const response = await api.put(`/api/services/${id}`, data);
    return response.data;
  },

  async delete(id: string) {
    await api.delete(`/api/services/${id}`);
  },

  async assignBarber(serviceId: string, barberId: string) {
    const response = await api.post(
      `/api/services/${serviceId}/barbers/${barberId}`
    );
    return response.data;
  },

  async removeBarber(serviceId: string, barberId: string) {
    const response = await api.delete(
      `/api/services/${serviceId}/barbers/${barberId}`
    );
    return response.data;
  },
};

