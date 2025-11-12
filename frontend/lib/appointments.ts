import api from './api';

export interface Appointment {
  id: string;
  barbershop_id: string;
  barber_id: string;
  service_id: string;
  client_id?: string;
  appointment_date: string;
  duration_minutes: number;
  price: number;
  client_name?: string;
  client_phone?: string;
  client_email?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
  notes?: string;
  created_at: string;
  updated_at?: string;
  cancelled_at?: string;
  completed_at?: string;
  barber?: {
    id: string;
    name: string;
  };
  service?: {
    id: string;
    name: string;
  };
  client?: {
    id: string;
    name: string;
  };
}

export interface AppointmentCreate {
  barber_id: string;
  service_id: string;
  client_id?: string;
  appointment_date: string;
  client_name?: string;
  client_phone?: string;
  client_email?: string;
  notes?: string;
}

export interface AvailabilityRequest {
  barber_id: string;
  service_id: string;
  date: string;
}

export const appointmentsService = {
  async getAll(params?: {
    barber_id?: string;
    status?: string;
    start_date?: string;
    end_date?: string;
  }) {
    const response = await api.get('/api/appointments', { params });
    return response.data;
  },

  async getById(id: string) {
    const response = await api.get(`/api/appointments/${id}`);
    return response.data;
  },

  async create(data: AppointmentCreate) {
    const response = await api.post('/api/appointments', data);
    return response.data;
  },

  async update(id: string, data: Partial<AppointmentCreate>) {
    const response = await api.put(`/api/appointments/${id}`, data);
    return response.data;
  },

  async cancel(id: string) {
    const response = await api.post(`/api/appointments/${id}/cancel`);
    return response.data;
  },

  async complete(id: string) {
    const response = await api.post(`/api/appointments/${id}/complete`);
    return response.data;
  },

  async checkAvailability(data: AvailabilityRequest) {
    const response = await api.post('/api/appointments/availability', data);
    return response.data;
  },
};

