import api from './api';

export interface Client {
  id: string;
  barbershop_id: string;
  name: string;
  email?: string;
  phone?: string;
  notes?: string;
  preferences?: string;
  total_visits: number;
  last_visit?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface ClientCreate {
  name: string;
  email?: string;
  phone?: string;
  notes?: string;
  preferences?: string;
}

export const clientsService = {
  async getAll(search?: string) {
    const params = search ? { search } : {};
    const response = await api.get('/api/clients', { params });
    return response.data;
  },

  async getById(id: string) {
    const response = await api.get(`/api/clients/${id}`);
    return response.data;
  },

  async create(data: ClientCreate) {
    const response = await api.post('/api/clients', data);
    return response.data;
  },

  async update(id: string, data: Partial<ClientCreate>) {
    const response = await api.put(`/api/clients/${id}`, data);
    return response.data;
  },

  async delete(id: string) {
    await api.delete(`/api/clients/${id}`);
  },
};

