'use client';

import { useEffect, useState } from 'react';
import { servicesService, Service } from '@/lib/services';
import CreateServiceModal from '@/components/Modals/CreateServiceModal';

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [serviceToEdit, setServiceToEdit] = useState<Service | null>(null);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const data = await servicesService.getAll();
      setServices(data);
    } catch (error) {
      console.error('Error fetching services:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar este servicio?')) return;

    try {
      await servicesService.delete(id);
      fetchServices();
    } catch (error) {
      alert('Error al eliminar servicio');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Cargando servicios...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Servicios</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          + Nuevo Servicio
        </button>
      </div>

      <CreateServiceModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setServiceToEdit(null);
        }}
        onSuccess={() => {
          fetchServices();
          setServiceToEdit(null);
        }}
        serviceToEdit={serviceToEdit}
      />

      {services.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-500 text-lg">No hay servicios registrados</p>
          <p className="text-gray-400 mt-2">
            Crea tu primer servicio para comenzar
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <div
              key={service.id}
              className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  {service.name}
                </h3>
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    service.is_active
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {service.is_active ? 'Activo' : 'Inactivo'}
                </span>
              </div>
              {service.description && (
                <p className="text-sm text-gray-600 mb-4">
                  {service.description}
                </p>
              )}
              <div className="flex justify-between items-center mb-4">
                <div>
                  <p className="text-xs text-gray-500">Duración</p>
                  <p className="text-sm font-medium text-gray-900">
                    {service.duration_minutes} min
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Precio</p>
                  <p className="text-sm font-medium text-gray-900">
                    ${service.price.toLocaleString()}
                  </p>
                </div>
              </div>
              {service.barbers && service.barbers.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-medium text-gray-500 mb-2">
                    Barberos:
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {service.barbers.map((barber) => (
                      <span
                        key={barber.id}
                        className="px-2 py-1 text-xs bg-primary-100 text-primary-800 rounded"
                      >
                        {barber.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => {
                    setServiceToEdit(service);
                    setIsModalOpen(true);
                  }}
                  className="flex-1 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                >
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(service.id)}
                  className="flex-1 px-3 py-2 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                >
                  Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

