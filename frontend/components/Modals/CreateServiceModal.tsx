'use client';

import { useState, useEffect } from 'react';
import { servicesService, ServiceCreate, Service } from '@/lib/services';

interface CreateServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  serviceToEdit?: Service | null;
}

export default function CreateServiceModal({
  isOpen,
  onClose,
  onSuccess,
  serviceToEdit,
}: CreateServiceModalProps) {
  const [formData, setFormData] = useState<ServiceCreate>({
    name: '',
    description: '',
    duration_minutes: 30,
    price: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Cargar datos del servicio cuando se abre el modal para editar
  useEffect(() => {
    if (isOpen && serviceToEdit) {
      setFormData({
        name: serviceToEdit.name || '',
        description: serviceToEdit.description || '',
        duration_minutes: serviceToEdit.duration_minutes || 30,
        price: serviceToEdit.price || 0,
      });
    } else if (isOpen && !serviceToEdit) {
      // Resetear formulario cuando se abre para crear
      setFormData({
        name: '',
        description: '',
        duration_minutes: 30,
        price: 0,
      });
    }
    setError('');
  }, [isOpen, serviceToEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (serviceToEdit) {
        // Actualizar servicio existente
        await servicesService.update(serviceToEdit.id, formData);
      } else {
        // Crear nuevo servicio
        await servicesService.create(formData);
      }
      onSuccess();
      onClose();
      setFormData({
        name: '',
        description: '',
        duration_minutes: 30,
        price: 0,
      });
    } catch (err: any) {
      // Si es error 401, el interceptor de axios ya maneja la redirección
      if (err.response?.status === 401) {
        setError('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
        return;
      }
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setError(detail.map((item: any) => item.msg).join(', '));
      } else {
        setError(detail || `Error al ${serviceToEdit ? 'actualizar' : 'crear'} servicio`);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-2xl font-bold mb-4">
          {serviceToEdit ? 'Editar Servicio' : 'Nuevo Servicio'}
        </h2>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Descripción
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Duración (min) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.duration_minutes}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      duration_minutes: parseInt(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Precio *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      price: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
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
                ? serviceToEdit
                  ? 'Actualizando...'
                  : 'Creando...'
                : serviceToEdit
                ? 'Actualizar Servicio'
                : 'Crear Servicio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

