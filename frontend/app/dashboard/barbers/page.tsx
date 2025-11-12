'use client';

import { useEffect, useState } from 'react';
import { barbersService, Barber, BarberCreate } from '@/lib/barbers';
import CreateBarberModal from '@/components/Modals/CreateBarberModal';
import { FiSearch, FiPlus, FiEdit, FiCamera } from 'react-icons/fi';

type FilterType = 'all' | 'active' | 'inactive';
type TabType = 'personal' | 'services' | 'hours';

export default function BarbersPage() {
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [selectedBarber, setSelectedBarber] = useState<Barber | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('personal');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Partial<BarberCreate>>({});

  useEffect(() => {
    fetchBarbers();
  }, []);

  useEffect(() => {
    if (selectedBarber) {
      setEditData({
        name: selectedBarber.name,
        email: selectedBarber.email,
        phone: selectedBarber.phone,
        specialization: selectedBarber.specialization,
        commission_percentage: selectedBarber.commission_percentage,
      });
    }
  }, [selectedBarber]);

  const fetchBarbers = async () => {
    try {
      setLoading(true);
      const data = await barbersService.getAll();
      setBarbers(data);
      // Seleccionar el primer barbero si no hay ninguno seleccionado
      if (!selectedBarber && data.length > 0) {
        setSelectedBarber(data[0]);
      }
    } catch (error) {
      console.error('Error fetching barbers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedBarber) return;

    try {
      await barbersService.update(selectedBarber.id, editData);
      await fetchBarbers();
      setIsEditing(false);
      // Actualizar el barbero seleccionado
      const updated = await barbersService.getById(selectedBarber.id);
      setSelectedBarber(updated);
    } catch (error: any) {
      alert(error.response?.data?.detail || 'Error al actualizar barbero');
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    if (selectedBarber) {
      setEditData({
        name: selectedBarber.name,
        email: selectedBarber.email,
        phone: selectedBarber.phone,
        specialization: selectedBarber.specialization,
        commission_percentage: selectedBarber.commission_percentage,
      });
    }
  };

  const filteredBarbers = barbers.filter((barber) => {
    const matchesSearch =
      barber.name.toLowerCase().includes(search.toLowerCase()) ||
      barber.email?.toLowerCase().includes(search.toLowerCase()) ||
      barber.phone?.includes(search);
    
    const matchesFilter =
      filter === 'all' ||
      (filter === 'active' && barber.is_active) ||
      (filter === 'inactive' && !barber.is_active);

    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Cargando barberos...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden w-full max-w-full p-6">
      {/* Header */}
      <header className="flex flex-wrap justify-between items-center gap-3 px-6 py-4 bg-white border-b border-gray-200 rounded-t-lg shrink-0 w-full max-w-full mb-6">
        <h1 className="text-3xl font-bold text-gray-900 truncate">Manage Barbers</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center gap-2 rounded-lg h-10 px-4 bg-primary-600 text-white text-sm font-bold hover:bg-primary-700 shrink-0 whitespace-nowrap"
        >
          <FiPlus className="text-base" />
          <span>Add New Barber</span>
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden min-w-0 w-full max-w-full -mx-6">
        {/* Left Column: Barber List */}
        <div className="w-1/3 min-w-[280px] max-w-[380px] bg-white border-r border-gray-200 flex flex-col shrink-0 overflow-hidden rounded-l-lg">
          {/* Search & Filter */}
          <div className="p-4 border-b border-gray-200 shrink-0">
            <label className="flex flex-col h-11 w-full">
              <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                <div className="text-gray-500 flex bg-gray-100 items-center justify-center pl-3 rounded-l-lg shrink-0">
                  <FiSearch className="text-xl" />
                </div>
                <input
                  className="flex w-full min-w-0 flex-1 resize-none rounded-r-lg text-gray-900 focus:outline-0 focus:ring-2 focus:ring-primary-500/50 border-none bg-gray-100 h-full placeholder:text-gray-500 px-2 pl-2 text-sm font-normal"
                  placeholder="Search barbers..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </label>
            <div className="flex gap-2 pt-3 overflow-x-hidden">
              <button
                onClick={() => setFilter('all')}
                className={`flex h-8 shrink-0 items-center justify-center gap-x-2 rounded-full px-3 ${
                  filter === 'all'
                    ? 'bg-primary-600/20 text-primary-600'
                    : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                }`}
              >
                <p className="text-sm font-medium">All</p>
              </button>
              <button
                onClick={() => setFilter('active')}
                className={`flex h-8 shrink-0 items-center justify-center gap-x-2 rounded-full px-3 ${
                  filter === 'active'
                    ? 'bg-primary-600/20 text-primary-600'
                    : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                }`}
              >
                <p className="text-sm font-medium">Active</p>
              </button>
              <button
                onClick={() => setFilter('inactive')}
                className={`flex h-8 shrink-0 items-center justify-center gap-x-2 rounded-full px-3 ${
                  filter === 'inactive'
                    ? 'bg-primary-600/20 text-primary-600'
                    : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                }`}
              >
                <p className="text-sm font-medium">Inactive</p>
              </button>
            </div>
          </div>

          {/* Barber List Items */}
          <div className="flex-1 overflow-y-auto">
            {filteredBarbers.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                No hay barberos que coincidan con la búsqueda
              </div>
            ) : (
              filteredBarbers.map((barber) => (
                <div
                  key={barber.id}
                  onClick={() => {
                    setSelectedBarber(barber);
                    setIsEditing(false);
                    setActiveTab('personal');
                  }}
                  className={`flex items-center gap-4 px-4 min-h-[72px] py-2 justify-between cursor-pointer border-l-4 transition-colors ${
                    selectedBarber?.id === barber.id
                      ? 'bg-primary-600/10 border-primary-600'
                      : 'bg-transparent border-transparent hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-primary-200 aspect-square rounded-full h-12 w-12 flex items-center justify-center">
                      <span className="text-primary-800 font-bold text-lg">
                        {barber.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex flex-col justify-center">
                      <p className="text-gray-900 text-base font-medium line-clamp-1">
                        {barber.name}
                      </p>
                      <p className="text-gray-500 text-sm font-normal line-clamp-2">
                        {barber.email || 'Sin email'}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <div className="flex size-7 items-center justify-center">
                      <div
                        className={`size-2.5 rounded-full ${
                          barber.is_active ? 'bg-green-500' : 'bg-gray-500'
                        }`}
                      ></div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Profile Details */}
        <div className="flex-1 p-6 lg:p-8 overflow-y-auto overflow-x-hidden bg-gray-50 min-w-0 max-w-full rounded-r-lg">
          {selectedBarber ? (
            <div className="max-w-4xl mx-auto w-full max-w-full">
              <div className="bg-white rounded-xl shadow-sm p-8 w-full max-w-full">
                {/* Profile Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-gray-200 w-full max-w-full">
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="relative shrink-0">
                      <div className="bg-primary-200 aspect-square rounded-full size-20 flex items-center justify-center">
                        <span className="text-primary-800 font-bold text-2xl">
                          {selectedBarber.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <button className="absolute bottom-0 right-0 flex items-center justify-center size-7 rounded-full bg-primary-600 text-white hover:bg-primary-700">
                        <FiCamera className="text-base" />
                      </button>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-2xl font-bold text-gray-900 truncate">
                        {selectedBarber.name}
                      </h2>
                      <p className="text-gray-500 truncate">
                        {selectedBarber.specialization || 'Barbero'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsEditing(!isEditing)}
                    className="flex items-center justify-center gap-2 rounded-lg h-10 px-4 bg-gray-100 text-gray-900 text-sm font-bold hover:bg-gray-200 shrink-0 whitespace-nowrap"
                  >
                    <FiEdit className="text-base" />
                    <span>Edit Profile</span>
                  </button>
                </div>

                {/* Information Tabs */}
                <div className="mt-6 w-full max-w-full">
                  <div className="border-b border-gray-200 w-full">
                    <nav className="-mb-px flex space-x-6 overflow-x-hidden w-full">
                      <button
                        onClick={() => setActiveTab('personal')}
                        className={`shrink-0 border-b-2 px-1 pb-3 text-sm font-medium ${
                          activeTab === 'personal'
                            ? 'border-primary-600 text-primary-600'
                            : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-900'
                        }`}
                      >
                        Personal Info
                      </button>
                      <button
                        onClick={() => setActiveTab('services')}
                        className={`shrink-0 border-b-2 px-1 pb-3 text-sm font-medium ${
                          activeTab === 'services'
                            ? 'border-primary-600 text-primary-600'
                            : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-900'
                        }`}
                      >
                        Services
                      </button>
                      <button
                        onClick={() => setActiveTab('hours')}
                        className={`shrink-0 border-b-2 px-1 pb-3 text-sm font-medium ${
                          activeTab === 'hours'
                            ? 'border-primary-600 text-primary-600'
                            : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-900'
                        }`}
                      >
                        Working Hours
                      </button>
                    </nav>
                  </div>
                </div>

                {/* Tab Content */}
                <div className="mt-8 w-full max-w-full">
                  {activeTab === 'personal' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-full">
                      <div className="min-w-0">
                        <label className="block text-sm font-medium text-gray-900 mb-1">
                          Full Name
                        </label>
                        <input
                          className="block w-full rounded-lg border-gray-300 bg-white text-gray-900 shadow-sm focus:border-primary-600 focus:ring-primary-600 text-sm"
                          type="text"
                          value={editData.name || ''}
                          onChange={(e) =>
                            setEditData({ ...editData, name: e.target.value })
                          }
                          disabled={!isEditing}
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="block text-sm font-medium text-gray-900 mb-1">
                          Email Address
                        </label>
                        <input
                          className="block w-full rounded-lg border-gray-300 bg-white text-gray-900 shadow-sm focus:border-primary-600 focus:ring-primary-600 text-sm"
                          type="email"
                          value={editData.email || ''}
                          onChange={(e) =>
                            setEditData({ ...editData, email: e.target.value })
                          }
                          disabled={!isEditing}
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="block text-sm font-medium text-gray-900 mb-1">
                          Phone Number
                        </label>
                        <input
                          className="block w-full rounded-lg border-gray-300 bg-white text-gray-900 shadow-sm focus:border-primary-600 focus:ring-primary-600 text-sm"
                          type="tel"
                          value={editData.phone || ''}
                          onChange={(e) =>
                            setEditData({ ...editData, phone: e.target.value })
                          }
                          disabled={!isEditing}
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="block text-sm font-medium text-gray-900 mb-1">
                          Employment Status
                        </label>
                        <select
                          className="block w-full rounded-lg border-gray-300 bg-white text-gray-900 shadow-sm focus:border-primary-600 focus:ring-primary-600 text-sm"
                          value={selectedBarber.is_active ? 'active' : 'inactive'}
                          onChange={(e) => {
                            const isActive = e.target.value === 'active';
                            setEditData({ ...editData, is_active: isActive });
                            // Actualizar inmediatamente el estado visual
                            setSelectedBarber({
                              ...selectedBarber,
                              is_active: isActive,
                            });
                          }}
                          disabled={!isEditing}
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {activeTab === 'services' && (
                    <div>
                      {selectedBarber.services && selectedBarber.services.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {selectedBarber.services.map((service) => (
                            <div
                              key={service.id}
                              className="p-4 border border-gray-200 rounded-lg"
                            >
                              <h3 className="font-semibold text-gray-900">{service.name}</h3>
                              {service.description && (
                                <p className="text-sm text-gray-500 mt-1">
                                  {service.description}
                                </p>
                              )}
                              <div className="mt-2 flex gap-4 text-sm text-gray-600">
                                {service.duration_minutes && (
                                  <span>{service.duration_minutes} min</span>
                                )}
                                {service.price && (
                                  <span>${service.price.toLocaleString()}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-gray-500">No hay servicios asignados</p>
                      )}
                    </div>
                  )}

                  {activeTab === 'hours' && (
                    <div>
                      <p className="text-gray-500">
                        {selectedBarber.work_schedule
                          ? 'Horarios configurados'
                          : 'No hay horarios configurados'}
                      </p>
                      {selectedBarber.work_schedule && (
                        <pre className="mt-4 p-4 bg-gray-100 rounded-lg text-sm">
                          {JSON.stringify(selectedBarber.work_schedule, null, 2)}
                        </pre>
                      )}
                    </div>
                  )}
                </div>

                {/* Save/Cancel Buttons */}
                {isEditing && (
                  <div className="mt-8 pt-6 border-t border-gray-200 flex justify-end gap-3">
                    <button
                      onClick={handleCancel}
                      className="flex items-center justify-center rounded-lg h-10 px-4 bg-gray-100 text-gray-900 text-sm font-bold hover:bg-gray-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSave}
                      className="flex items-center justify-center rounded-lg h-10 px-4 bg-primary-600 text-white text-sm font-bold hover:bg-primary-700"
                    >
                      Save Changes
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-gray-500">
                <p className="text-lg">Selecciona un barbero para ver sus detalles</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <CreateBarberModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          fetchBarbers();
          setIsModalOpen(false);
        }}
      />
    </div>
  );
}

