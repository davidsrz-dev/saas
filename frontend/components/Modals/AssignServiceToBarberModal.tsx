'use client';

import { useEffect, useState } from 'react';
import { barbersService, Barber } from '@/lib/barbers';
import { servicesService, Service } from '@/lib/services';

interface AssignServiceToBarberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  barber: Barber | null;
}

export default function AssignServiceToBarberModal({
  isOpen,
  onClose,
  onSuccess,
  barber,
}: AssignServiceToBarberModalProps) {
  const [services, setServices] = useState<Service[]>([]);
  const [assignedServices, setAssignedServices] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (isOpen && barber) {
      fetchServices();
      // Cargar servicios actuales del barbero desde el servidor
      loadBarberServices();
    }
  }, [isOpen, barber]);

  const loadBarberServices = async () => {
    if (!barber) return;
    try {
      const currentBarber = await barbersService.getById(barber.id);
      if (currentBarber.services) {
        setAssignedServices(currentBarber.services.map((s) => s.id));
      } else {
        setAssignedServices([]);
      }
    } catch (error) {
      console.error('Error loading barber services:', error);
      setAssignedServices([]);
    }
  };

  const fetchServices = async () => {
    try {
      const data = await servicesService.getAll();
      setServices(data);
    } catch (error) {
      console.error('Error fetching services:', error);
    }
  };

  const handleToggleService = (serviceId: string) => {
    setAssignedServices((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const handleSave = async () => {
    if (!barber) return;

    setError('');
    setLoading(true);

    try {
      // Obtener servicios actuales del barbero con relaciones cargadas
      const currentBarber = await barbersService.getById(barber.id);
      const currentServiceIds = currentBarber.services?.map((s) => s.id) || [];

      // Agregar servicios nuevos
      const toAdd = assignedServices.filter((id) => !currentServiceIds.includes(id));
      console.log('Servicios a agregar:', toAdd);
      for (const serviceId of toAdd) {
        try {
          await barbersService.assignService(barber.id, serviceId);
          console.log(`Servicio ${serviceId} asignado correctamente`);
        } catch (err: any) {
          console.error(`Error asignando servicio ${serviceId}:`, err);
          const detail = err.response?.data?.detail;
          throw new Error(detail || `Error al asignar servicio ${serviceId}`);
        }
      }

      // Remover servicios que ya no están asignados
      const toRemove = currentServiceIds.filter((id) => !assignedServices.includes(id));
      console.log('Servicios a remover:', toRemove);
      for (const serviceId of toRemove) {
        try {
          await barbersService.removeService(barber.id, serviceId);
          console.log(`Servicio ${serviceId} removido correctamente`);
        } catch (err: any) {
          console.error(`Error removiendo servicio ${serviceId}:`, err);
          const detail = err.response?.data?.detail;
          throw new Error(detail || `Error al remover servicio ${serviceId}`);
        }
      }

      // Recargar los servicios del barbero para verificar que se guardaron
      await loadBarberServices();
      
      setSuccess(true);
      setError('');
      
      // Esperar un momento para mostrar el mensaje de éxito
      await new Promise((resolve) => setTimeout(resolve, 1000));

      onSuccess();
      onClose();
      setSuccess(false);
    } catch (err: any) {
      console.error('Error completo:', err);
      const detail = err.response?.data?.detail || err.message;
      setError(detail || 'Error al asignar servicios');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !barber) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-2xl font-bold mb-4">
          Asignar Servicios a {barber.name}
        </h2>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
            ✓ Servicios guardados correctamente
          </div>
        )}

        <div className="space-y-2 max-h-96 overflow-y-auto mb-4">
          {services.length === 0 ? (
            <p className="text-gray-500 text-sm">
              No hay servicios disponibles. Crea servicios primero.
            </p>
          ) : (
            services.map((service) => (
              <label
                key={service.id}
                className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={assignedServices.includes(service.id)}
                  onChange={() => handleToggleService(service.id)}
                  className="mr-3 h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">{service.name}</div>
                  <div className="text-sm text-gray-500">
                    ${service.price} • {service.duration_minutes} min
                  </div>
                </div>
              </label>
            ))
          )}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {loading ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}

