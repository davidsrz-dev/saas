'use client';

import { useEffect, useState } from 'react';
import { appointmentsService, AppointmentCreate, Appointment } from '@/lib/appointments';
import { barbersService, Barber } from '@/lib/barbers';
import { servicesService, Service } from '@/lib/services';
import { clientsService, Client } from '@/lib/clients';
import { format } from 'date-fns';

interface CreateAppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  appointmentToEdit?: Appointment | null;
}

export default function CreateAppointmentModal({
  isOpen,
  onClose,
  onSuccess,
  appointmentToEdit,
}: CreateAppointmentModalProps) {
  const [formData, setFormData] = useState<AppointmentCreate>({
    barber_id: '',
    service_id: '',
    client_id: '',
    appointment_date: '',
    client_name: '',
    client_phone: '',
    client_email: '',
    notes: '',
  });
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState('');
  const [availabilityError, setAvailabilityError] = useState('');
  const [useExistingClient, setUseExistingClient] = useState(true);
  
  // Todos los barberos pueden ofrecer todos los servicios
  const availableServices = services;

  useEffect(() => {
    if (isOpen) {
      fetchData();
      if (appointmentToEdit) {
        // Cargar datos de la cita a editar
        const appointmentDate = new Date(appointmentToEdit.appointment_date);
        const formattedDate = format(appointmentDate, "yyyy-MM-dd'T'HH:mm");
        
        setFormData({
          barber_id: appointmentToEdit.barber?.id || appointmentToEdit.barber_id || '',
          service_id: appointmentToEdit.service?.id || appointmentToEdit.service_id || '',
          client_id: appointmentToEdit.client?.id || appointmentToEdit.client_id || '',
          appointment_date: formattedDate,
          client_name: appointmentToEdit.client?.name || appointmentToEdit.client_name || '',
          client_phone: appointmentToEdit.client?.phone || appointmentToEdit.client_phone || '',
          client_email: appointmentToEdit.client?.email || appointmentToEdit.client_email || '',
          notes: appointmentToEdit.notes || '',
        });
        
        // Determinar si usar cliente existente basado en si tiene client_id
        setUseExistingClient(!!(appointmentToEdit.client?.id || appointmentToEdit.client_id));
      } else {
        // Resetear formulario para nueva cita
        setFormData({
          barber_id: '',
          service_id: '',
          client_id: '',
          appointment_date: '',
          client_name: '',
          client_phone: '',
          client_email: '',
          notes: '',
        });
        setUseExistingClient(true);
      }
    }
  }, [isOpen, appointmentToEdit]);

  useEffect(() => {
    if (formData.barber_id && formData.service_id && formData.appointment_date) {
      fetchAvailableSlots();
    }
  }, [formData.barber_id, formData.service_id, formData.appointment_date]);

  const fetchData = async () => {
    try {
      const [barbersData, servicesData, clientsData] = await Promise.all([
        barbersService.getAll(),
        servicesService.getAll(),
        clientsService.getAll(),
      ]);
      setBarbers(barbersData);
      setServices(servicesData);
      setClients(clientsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const fetchAvailableSlots = async () => {
    if (!formData.barber_id || !formData.service_id || !formData.appointment_date) {
      setAvailableSlots([]);
      setAvailabilityError('');
      return;
    }

    // Todos los barberos pueden ofrecer todos los servicios
    // No se requiere validación de servicios asignados

    try {
      setLoadingSlots(true);
      setAvailabilityError('');
      const date = new Date(formData.appointment_date);
      
      // Verificar que la fecha no sea en el pasado
      if (date < new Date()) {
        setAvailabilityError('No puedes crear citas en el pasado');
        setAvailableSlots([]);
        return;
      }
      
      const response = await appointmentsService.checkAvailability({
        barber_id: formData.barber_id,
        service_id: formData.service_id,
        date: date.toISOString(),
      });
      
      setAvailableSlots(
        response.available_slots.map((slot: string) =>
          format(new Date(slot), "yyyy-MM-dd'T'HH:mm")
        )
      );
      
      if (response.reason) {
        setAvailabilityError(response.reason);
      }
    } catch (error: any) {
      const detail = error.response?.data?.detail;
      setAvailabilityError(detail || 'Error al verificar disponibilidad');
      setAvailableSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.barber_id || !formData.service_id || !formData.appointment_date) {
      setError('Por favor completa todos los campos requeridos');
      return;
    }

    if (useExistingClient && !formData.client_id) {
      setError('Por favor selecciona un cliente');
      return;
    }

    if (!useExistingClient && !formData.client_name) {
      setError('Por favor ingresa el nombre del cliente');
      return;
    }

    setLoading(true);

    try {
      const appointmentData: AppointmentCreate = {
        barber_id: formData.barber_id,
        service_id: formData.service_id,
        appointment_date: new Date(formData.appointment_date).toISOString(),
        notes: formData.notes,
      };

      if (useExistingClient && formData.client_id) {
        appointmentData.client_id = formData.client_id;
      } else {
        appointmentData.client_name = formData.client_name;
        appointmentData.client_phone = formData.client_phone;
        appointmentData.client_email = formData.client_email;
      }

      if (appointmentToEdit) {
        // Actualizar cita existente
        await appointmentsService.update(appointmentToEdit.id, appointmentData);
      } else {
        // Crear nueva cita
        await appointmentsService.create(appointmentData);
      }
      onSuccess();
      onClose();
      setFormData({
        barber_id: '',
        service_id: '',
        client_id: '',
        appointment_date: '',
        client_name: '',
        client_phone: '',
        client_email: '',
        notes: '',
      });
      setUseExistingClient(true);
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setError(detail.map((item: any) => item.msg).join(', '));
      } else {
        setError(detail || 'Error al crear cita');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[200] overflow-y-auto">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl my-8">
        <h2 className="text-2xl font-bold mb-4">
          {appointmentToEdit ? 'Editar Cita' : 'Nueva Cita'}
        </h2>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Barbero *
                </label>
                <select
                  required
                  value={formData.barber_id}
                  onChange={(e) =>
                    setFormData({ ...formData, barber_id: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">Seleccionar barbero</option>
                  {barbers.map((barber) => (
                    <option key={barber.id} value={barber.id}>
                      {barber.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Servicio *
                </label>
                <select
                  required
                  value={formData.service_id}
                  onChange={(e) =>
                    setFormData({ ...formData, service_id: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                  disabled={!formData.barber_id}
                >
                  <option value="">
                    {formData.barber_id
                      ? 'Seleccionar servicio'
                      : 'Primero selecciona un barbero'}
                  </option>
                  {availableServices.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} - ${service.price} ({service.duration_minutes} min)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fecha y Hora *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.appointment_date}
                onChange={(e) =>
                  setFormData({ ...formData, appointment_date: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
              />
              {loadingSlots && (
                <p className="text-sm text-gray-500 mt-1">Verificando disponibilidad...</p>
              )}
              {availabilityError && (
                <p className="text-sm text-red-600 mt-1">{availabilityError}</p>
              )}
              {availableSlots.length > 0 && !loadingSlots && !availabilityError && (
                <p className="text-sm text-green-600 mt-1">
                  ✓ {availableSlots.length} horarios disponibles en este día
                </p>
              )}
              {availableSlots.length === 0 && formData.appointment_date && !loadingSlots && !availabilityError && formData.barber_id && formData.service_id && (
                <p className="text-sm text-yellow-600 mt-1">
                  No hay horarios disponibles en esta fecha. Intenta con otra fecha u hora.
                </p>
              )}
            </div>

            <div>
              <label className="flex items-center mb-2">
                <input
                  type="checkbox"
                  checked={useExistingClient}
                  onChange={(e) => setUseExistingClient(e.target.checked)}
                  className="mr-2"
                />
                <span className="text-sm font-medium text-gray-700">
                  Usar cliente existente
                </span>
              </label>
            </div>

            {useExistingClient ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cliente *
                </label>
                <select
                  required={useExistingClient}
                  value={formData.client_id}
                  onChange={(e) =>
                    setFormData({ ...formData, client_id: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">Seleccionar cliente</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name} {client.phone && `- ${client.phone}`}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre del Cliente *
                  </label>
                  <input
                    type="text"
                    required={!useExistingClient}
                    value={formData.client_name}
                    onChange={(e) =>
                      setFormData({ ...formData, client_name: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    value={formData.client_phone}
                    onChange={(e) =>
                      setFormData({ ...formData, client_phone: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.client_email}
                    onChange={(e) =>
                      setFormData({ ...formData, client_email: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notas
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {loading 
                ? (appointmentToEdit ? 'Guardando...' : 'Creando...') 
                : (appointmentToEdit ? 'Guardar Cambios' : 'Crear Cita')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

