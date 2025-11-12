'use client';

import { useEffect, useState } from 'react';
import { clientsService, Client } from '@/lib/clients';
import { format } from 'date-fns';
import CreateClientModal from '@/components/Modals/CreateClientModal';
import { FiUserPlus, FiSearch, FiChevronLeft, FiChevronRight, FiEye, FiChevronDown } from 'react-icons/fi';
import { es } from 'date-fns/locale';

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [clientToEdit, setClientToEdit] = useState<Client | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [lastVisitFilter, setLastVisitFilter] = useState<string>('all');
  const [totalVisitsFilter, setTotalVisitsFilter] = useState<string>('all');
  const [barberFilter, setBarberFilter] = useState<string>('all');

  useEffect(() => {
    fetchClients();
  }, [search]);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const data = await clientsService.getAll(search || undefined);
      setClients(data);
    } catch (error) {
      console.error('Error fetching clients:', error);
    } finally {
      setLoading(false);
    }
  };

  // Paginación
  const totalPages = Math.ceil(clients.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedClients = clients.slice(startIndex, endIndex);

  // Función para obtener iniciales del nombre
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Función para obtener color de avatar basado en el nombre
  const getAvatarColor = (name: string) => {
    const colors = [
      'bg-blue-500',
      'bg-green-500',
      'bg-purple-500',
      'bg-pink-500',
      'bg-yellow-500',
      'bg-indigo-500',
      'bg-red-500',
      'bg-teal-500',
    ];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Cargando clientes...</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="w-full max-w-7xl mx-auto">
        {/* Page Heading */}
        <div className="flex flex-wrap justify-between gap-4 items-center mb-6">
          <div className="flex min-w-72 flex-col gap-2">
            <h1 className="text-slate-900 text-4xl font-black leading-tight tracking-[-0.033em]">
              Clientes
            </h1>
            <p className="text-slate-500 text-base font-normal leading-normal">
              Gestiona tu directorio de clientes.
            </p>
          </div>
          <button
            onClick={() => {
              setClientToEdit(null);
              setIsModalOpen(true);
            }}
            className="flex min-w-[84px] cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-lg h-10 px-4 bg-primary-600 text-white text-sm font-bold leading-normal tracking-[0.015em] hover:bg-primary-700"
          >
            <FiUserPlus className="text-lg" />
            <span className="truncate">Nuevo Cliente</span>
          </button>
        </div>

        <CreateClientModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setClientToEdit(null);
          }}
          onSuccess={() => {
            fetchClients();
            setClientToEdit(null);
          }}
          clientToEdit={clientToEdit}
        />

        {/* Search and Filter Section */}
        <div className="w-full bg-white border border-slate-200 rounded-xl p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search Bar */}
            <div className="md:col-span-2">
              <label className="flex flex-col min-w-40 h-12 w-full">
                <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                  <div className="text-slate-500 flex bg-slate-100 items-center justify-center pl-4 rounded-l-lg">
                    <FiSearch className="text-xl" />
                  </div>
                  <input
                    className="flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-slate-900 focus:outline-0 focus:ring-2 focus:ring-primary-500/50 border-none bg-slate-100 h-full placeholder:text-slate-500 px-4 rounded-l-none border-l-0 pl-2 text-base font-normal leading-normal"
                    placeholder="Buscar por nombre, teléfono o email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </label>
            </div>
            {/* Filters */}
            <div className="flex items-center gap-2 overflow-x-auto">
              <button className="flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-slate-100 hover:bg-slate-200 pl-4 pr-3">
                <p className="text-slate-800 text-sm font-medium leading-normal">
                  Última Visita
                </p>
                <FiChevronDown className="text-slate-600 text-base" />
              </button>
              <button className="flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-slate-100 hover:bg-slate-200 pl-4 pr-3">
                <p className="text-slate-800 text-sm font-medium leading-normal">
                  Total Visitas
                </p>
                <FiChevronDown className="text-slate-600 text-base" />
              </button>
              <button className="flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-slate-100 hover:bg-slate-200 pl-4 pr-3">
                <p className="text-slate-800 text-sm font-medium leading-normal">
                  Barbero
                </p>
                <FiChevronDown className="text-slate-600 text-base" />
              </button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div>
          <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-white">
            {clients.length === 0 ? (
              <div className="w-full p-16 text-center">
                <div className="flex flex-col items-center gap-4">
                  <div className={`h-16 w-16 rounded-full ${getAvatarColor('')} flex items-center justify-center text-white text-2xl font-bold`}>
                    <FiUserPlus className="text-3xl" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-800">
                    No hay clientes registrados
                  </h3>
                  <p className="text-slate-500">
                    Crea tu primer cliente para comenzar
                  </p>
                </div>
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Nombre del Cliente
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Información de Contacto
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Total Visitas
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Última Visita
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {paginatedClients.map((client) => (
                    <tr
                      key={client.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div
                            className={`h-10 w-10 rounded-full ${getAvatarColor(
                              client.name
                            )} flex items-center justify-center text-white text-sm font-bold`}
                          >
                            {getInitials(client.name)}
                          </div>
                          <div className="text-sm font-medium text-slate-900">
                            {client.name}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {client.phone 
                          ? client.phone.length === 10 
                            ? `(${client.phone.slice(0, 3)}) ${client.phone.slice(3, 6)}-${client.phone.slice(6)}`
                            : client.phone
                          : client.email || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {client.total_visits}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {client.last_visit
                          ? format(new Date(client.last_visit), 'd MMM, yyyy', {
                              locale: es,
                            })
                          : 'Nunca'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => {
                            setClientToEdit(client);
                            setIsModalOpen(true);
                          }}
                          className="text-primary-600 hover:text-primary-700"
                        >
                          Ver Detalles
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Pagination */}
        {clients.length > 0 && (
          <div className="flex items-center justify-between mt-6">
            <p className="text-sm text-slate-500">
              Mostrando{' '}
              <span className="font-medium text-slate-700">
                {startIndex + 1}
              </span>{' '}
              a{' '}
              <span className="font-medium text-slate-700">
                {Math.min(endIndex, clients.length)}
              </span>{' '}
              de{' '}
              <span className="font-medium text-slate-700">
                {clients.length}
              </span>{' '}
              resultados
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="flex items-center justify-center h-9 w-9 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiChevronLeft className="text-xl" />
              </button>
              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={currentPage === totalPages}
                className="flex items-center justify-center h-9 w-9 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiChevronRight className="text-xl" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

