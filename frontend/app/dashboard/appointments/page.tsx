"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { appointmentsService, Appointment } from "@/lib/appointments";
import { barbersService, Barber } from "@/lib/barbers";
import { format } from "date-fns";
import CreateAppointmentModal from "@/components/Modals/CreateAppointmentModal";
import {
  FiSearch,
  FiPlus,
  FiEdit,
  FiX,
  FiEye,
  FiCalendar,
  FiClock,
  FiUser,
} from "react-icons/fi";

function AppointmentsContent() {
  const searchParams = useSearchParams();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [appointmentToEdit, setAppointmentToEdit] =
    useState<Appointment | null>(null);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("today");
  const [statusFilter, setStatusFilter] = useState("confirmed");
  const [barberFilter, setBarberFilter] = useState("all");
  const [selectedAppointments, setSelectedAppointments] = useState<Set<string>>(
    new Set()
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [openDateFilter, setOpenDateFilter] = useState(false);
  const [openStatusFilter, setOpenStatusFilter] = useState(false);
  const [openBarberFilter, setOpenBarberFilter] = useState(false);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchAppointments();
    fetchBarbers();
    // Abrir modal si viene el parámetro new=true
    if (searchParams.get("new") === "true") {
      setIsModalOpen(true);
    }
  }, [searchParams]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const params: any = {};

      // Aplicar filtros
      if (barberFilter !== "all") {
        params.barber_id = barberFilter;
      }
      if (statusFilter !== "all") {
        params.status = statusFilter;
      }
      if (dateFilter === "today") {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        params.start_date = today.toISOString();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        params.end_date = tomorrow.toISOString();
      } else if (dateFilter === "week") {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        params.start_date = startOfWeek.toISOString();
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 7);
        params.end_date = endOfWeek.toISOString();
      } else if (dateFilter === "month") {
        const today = new Date();
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        params.start_date = startOfMonth.toISOString();
        const endOfMonth = new Date(
          today.getFullYear(),
          today.getMonth() + 1,
          0
        );
        endOfMonth.setHours(23, 59, 59, 999);
        params.end_date = endOfMonth.toISOString();
      }

      const data = await appointmentsService.getAll(params);
      setAppointments(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Error al cargar citas");
    } finally {
      setLoading(false);
    }
  };

  const fetchBarbers = async () => {
    try {
      const data = await barbersService.getAll();
      setBarbers(data);
    } catch (err: any) {
      console.error("Error fetching barbers:", err);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [dateFilter, statusFilter, barberFilter]);

  // Cerrar dropdowns al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      // Cerrar si el clic no está dentro de ningún dropdown y no es en un input de búsqueda
      if (
        !target.closest(".filter-dropdown") &&
        !target.closest("input[type='text']") &&
        !target.closest("input[type='search']")
      ) {
        setOpenDateFilter(false);
        setOpenStatusFilter(false);
        setOpenBarberFilter(false);
      }
    };

    if (openDateFilter || openStatusFilter || openBarberFilter) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [openDateFilter, openStatusFilter, openBarberFilter]);

  const handleCancel = async (id: string) => {
    if (!confirm("¿Estás seguro de cancelar esta cita?")) return;

    try {
      await appointmentsService.cancel(id);
      fetchAppointments();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Error al cancelar cita");
    }
  };

  const handleComplete = async (id: string) => {
    try {
      await appointmentsService.complete(id);
      fetchAppointments();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Error al completar cita");
    }
  };

  const toggleSelectAppointment = (id: string) => {
    const newSelected = new Set(selectedAppointments);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedAppointments(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedAppointments.size === filteredAppointments.length) {
      setSelectedAppointments(new Set());
    } else {
      setSelectedAppointments(
        new Set(filteredAppointments.map((apt) => apt.id))
      );
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
      case "confirmed":
        return "bg-yellow-500 text-gray-900 dark:bg-yellow-600 dark:text-gray-100";
      case "completed":
        return "bg-green-500 text-gray-900 dark:bg-green-600 dark:text-gray-100";
      case "cancelled":
        return "bg-red-500 text-gray-900 dark:bg-red-600 dark:text-gray-100";
      default:
        return "bg-gray-500 text-gray-900";
    }
  };

  const getStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
      pending: "Pendiente",
      confirmed: "Próxima",
      completed: "Completada",
      cancelled: "Cancelada",
      no_show: "No se presentó",
    };
    return statusMap[status] || status;
  };

  const getDateFilterText = () => {
    switch (dateFilter) {
      case "today":
        return "Hoy";
      case "week":
        return "Esta Semana";
      case "month":
        return "Este Mes";
      case "all":
        return "Todas";
      default:
        return "Hoy";
    }
  };

  const getStatusFilterText = () => {
    switch (statusFilter) {
      case "confirmed":
        return "Próximas";
      case "completed":
        return "Completadas";
      case "cancelled":
        return "Canceladas";
      default:
        return "Todas";
    }
  };

  const filteredAppointments = appointments.filter((apt) => {
    const matchesSearch =
      !search ||
      (apt.client?.name || apt.client_name || "")
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      (apt.client?.phone || apt.client_phone || "").includes(search);
    return matchesSearch;
  });

  const totalPages = Math.ceil(filteredAppointments.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedAppointments = filteredAppointments.slice(
    startIndex,
    endIndex
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Cargando citas...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <header className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-4xl font-black text-gray-900 tracking-tight">
          Citas
        </h1>
        <button
          onClick={() => {
            // Cerrar todos los dropdowns antes de abrir el modal
            setOpenDateFilter(false);
            setOpenStatusFilter(false);
            setOpenBarberFilter(false);
            // Pequeño delay para asegurar que los dropdowns se cierren antes del modal
            setTimeout(() => {
              setAppointmentToEdit(null);
              setIsModalOpen(true);
            }, 10);
          }}
          className="flex items-center justify-center gap-2 rounded-lg h-10 px-4 bg-primary-600 text-white text-sm font-bold hover:bg-primary-700 transition-colors"
        >
          <FiPlus className="text-xl" />
          <span>Nueva Cita</span>
        </button>
      </header>

      <CreateAppointmentModal
        isOpen={isModalOpen}
        onClose={() => {
          // Cerrar todos los dropdowns al cerrar el modal
          setOpenDateFilter(false);
          setOpenStatusFilter(false);
          setOpenBarberFilter(false);
          setIsModalOpen(false);
          setAppointmentToEdit(null);
        }}
        onSuccess={() => {
          // Cerrar todos los dropdowns al guardar
          setOpenDateFilter(false);
          setOpenStatusFilter(false);
          setOpenBarberFilter(false);
          fetchAppointments();
          setAppointmentToEdit(null);
        }}
        appointmentToEdit={appointmentToEdit}
      />

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Control Bar */}
      <div className="space-y-4">
        {/* Search Bar */}
        <div className="flex items-center gap-3">
          <label className="flex-1">
            <div className="relative flex w-full items-stretch">
              <FiSearch className="text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 text-xl z-10" />
              <input
                className="flex w-full min-w-0 flex-1 rounded-lg text-gray-900 focus:outline-0 focus:ring-2 focus:ring-primary-500/50 border border-gray-300 bg-white h-12 placeholder:text-gray-500 pl-10 pr-4 text-base font-normal relative z-0"
                placeholder="Buscar por nombre de cliente, teléfono..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={() => {
                  // Cerrar todos los dropdowns cuando se hace clic en la búsqueda
                  setOpenDateFilter(false);
                  setOpenStatusFilter(false);
                  setOpenBarberFilter(false);
                }}
              />
            </div>
          </label>
        </div>

        {/* Filters */}
        <div
          className="flex flex-wrap gap-3 pb-2 relative"
          style={{ zIndex: 50 }}
        >
          {/* Date Filter */}
          <div className="relative filter-dropdown">
            <button
              onClick={() => {
                setOpenDateFilter(!openDateFilter);
                setOpenStatusFilter(false);
                setOpenBarberFilter(false);
              }}
              className={`flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg border px-3 transition-colors ${
                dateFilter !== "all"
                  ? "bg-primary-600/10 border-primary-600 text-primary-600"
                  : "bg-white border-gray-300 text-gray-800 hover:bg-gray-50"
              }`}
            >
              <FiCalendar className="text-xl" />
              <p className="text-sm font-medium">
                Fecha: {getDateFilterText()}
              </p>
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            {openDateFilter && (
              <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-lg shadow-xl z-[150] border-2 border-primary-500/30 overflow-visible">
                <div className="p-4 border-b border-gray-200">
                  <h3 className="text-lg font-bold text-gray-900">Fecha</h3>
                </div>
                <div className="py-2">
                  <button
                    onClick={() => {
                      setDateFilter("all");
                      setOpenDateFilter(false);
                    }}
                    className={`w-full text-left px-4 py-3 text-base transition-colors ${
                      dateFilter === "all"
                        ? "bg-primary-50 text-primary-600 font-semibold"
                        : "text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    Todas
                  </button>
                  <button
                    onClick={() => {
                      setDateFilter("today");
                      setOpenDateFilter(false);
                    }}
                    className={`w-full text-left px-4 py-3 text-base transition-colors ${
                      dateFilter === "today"
                        ? "bg-primary-50 text-primary-600 font-semibold"
                        : "text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    Hoy
                  </button>
                  <button
                    onClick={() => {
                      setDateFilter("week");
                      setOpenDateFilter(false);
                    }}
                    className={`w-full text-left px-4 py-3 text-base transition-colors ${
                      dateFilter === "week"
                        ? "bg-primary-50 text-primary-600 font-semibold"
                        : "text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    Esta Semana
                  </button>
                  <button
                    onClick={() => {
                      setDateFilter("month");
                      setOpenDateFilter(false);
                    }}
                    className={`w-full text-left px-4 py-3 text-base transition-colors ${
                      dateFilter === "month"
                        ? "bg-primary-50 text-primary-600 font-semibold"
                        : "text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    Este Mes
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Status Filter */}
          <div className="relative filter-dropdown">
            <button
              onClick={() => {
                setOpenStatusFilter(!openStatusFilter);
                setOpenDateFilter(false);
                setOpenBarberFilter(false);
              }}
              className={`flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg border px-3 transition-colors ${
                statusFilter !== "all"
                  ? "bg-primary-600/10 border-primary-600 text-primary-600"
                  : "bg-white border-gray-300 text-gray-800 hover:bg-gray-50"
              }`}
            >
              <FiClock className="text-xl" />
              <p className="text-sm font-medium">
                Estado: {getStatusFilterText()}
              </p>
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            {openStatusFilter && (
              <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-lg shadow-xl z-[150] border-2 border-primary-500/30 overflow-visible">
                <div className="p-4 border-b border-gray-200">
                  <h3 className="text-lg font-bold text-gray-900">Estado</h3>
                </div>
                <div className="py-2">
                  <button
                    onClick={() => {
                      setStatusFilter("all");
                      setOpenStatusFilter(false);
                    }}
                    className={`w-full text-left px-4 py-3 text-base transition-colors ${
                      statusFilter === "all"
                        ? "bg-primary-50 text-primary-600 font-semibold"
                        : "text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    Todas
                  </button>
                  <button
                    onClick={() => {
                      setStatusFilter("confirmed");
                      setOpenStatusFilter(false);
                    }}
                    className={`w-full text-left px-4 py-3 text-base transition-colors ${
                      statusFilter === "confirmed"
                        ? "bg-primary-50 text-primary-600 font-semibold"
                        : "text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    Próximas
                  </button>
                  <button
                    onClick={() => {
                      setStatusFilter("completed");
                      setOpenStatusFilter(false);
                    }}
                    className={`w-full text-left px-4 py-3 text-base transition-colors ${
                      statusFilter === "completed"
                        ? "bg-primary-50 text-primary-600 font-semibold"
                        : "text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    Completadas
                  </button>
                  <button
                    onClick={() => {
                      setStatusFilter("cancelled");
                      setOpenStatusFilter(false);
                    }}
                    className={`w-full text-left px-4 py-3 text-base transition-colors ${
                      statusFilter === "cancelled"
                        ? "bg-primary-50 text-primary-600 font-semibold"
                        : "text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    Canceladas
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Barber Filter */}
          <div className="relative filter-dropdown">
            <button
              onClick={() => {
                setOpenBarberFilter(!openBarberFilter);
                setOpenDateFilter(false);
                setOpenStatusFilter(false);
              }}
              className={`flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg border px-3 transition-colors ${
                barberFilter !== "all"
                  ? "bg-primary-600/10 border-primary-600 text-primary-600"
                  : "bg-white border-gray-300 text-gray-800 hover:bg-gray-50"
              }`}
            >
              <FiUser className="text-xl" />
              <p className="text-sm font-medium">
                Barbero:{" "}
                {barberFilter === "all"
                  ? "Todos"
                  : barbers.find((b) => b.id === barberFilter)?.name || "Todos"}
              </p>
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            {openBarberFilter && (
              <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-lg shadow-xl z-[150] border-2 border-primary-500/30 overflow-visible">
                <div className="p-4 border-b border-gray-200">
                  <h3 className="text-lg font-bold text-gray-900">Barbero</h3>
                </div>
                <div className="py-2 max-h-[400px] overflow-y-auto">
                  <button
                    onClick={() => {
                      setBarberFilter("all");
                      setOpenBarberFilter(false);
                    }}
                    className={`w-full text-left px-4 py-3 text-base transition-colors ${
                      barberFilter === "all"
                        ? "bg-primary-50 text-primary-600 font-semibold"
                        : "text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    Todos
                  </button>
                  {barbers.map((barber) => (
                    <button
                      key={barber.id}
                      onClick={() => {
                        setBarberFilter(barber.id);
                        setOpenBarberFilter(false);
                      }}
                      className={`w-full text-left px-4 py-3 text-base transition-colors ${
                        barberFilter === barber.id
                          ? "bg-primary-50 text-primary-600 font-semibold"
                          : "text-gray-800 hover:bg-gray-50"
                      }`}
                    >
                      {barber.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Appointments Table */}
      {filteredAppointments.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-16 text-center mt-8">
          <div className="flex flex-col items-center gap-4">
            <FiCalendar className="text-6xl text-gray-400" />
            <h3 className="text-lg font-semibold text-gray-800">
              No se encontraron citas
            </h3>
            <p className="text-gray-500">
              Intenta ajustar tus filtros o crea una nueva cita.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-2 flex items-center justify-center gap-2 rounded-lg h-10 px-4 bg-primary-600 text-white text-sm font-bold hover:bg-primary-700 transition-colors"
            >
              <FiPlus className="text-xl" />
              <span>Nueva Cita</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-500">
              <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                <tr>
                  <th className="p-4" scope="col">
                    <input
                      type="checkbox"
                      checked={
                        selectedAppointments.size ===
                          filteredAppointments.length &&
                        filteredAppointments.length > 0
                      }
                      onChange={toggleSelectAll}
                      className="rounded border-gray-300"
                    />
                  </th>
                  <th className="px-6 py-3" scope="col">
                    Nombre del Cliente
                  </th>
                  <th className="px-6 py-3" scope="col">
                    Servicio
                  </th>
                  <th className="px-6 py-3" scope="col">
                    Barbero
                  </th>
                  <th className="px-6 py-3" scope="col">
                    Fecha y Hora
                  </th>
                  <th className="px-6 py-3" scope="col">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-right" scope="col">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedAppointments.map((apt) => (
                  <tr
                    key={apt.id}
                    className="bg-white border-b hover:bg-gray-50"
                  >
                    <td className="p-4">
                      <input
                        type="checkbox"
                        checked={selectedAppointments.has(apt.id)}
                        onChange={() => toggleSelectAppointment(apt.id)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">
                      {apt.client?.name || apt.client_name || "Sin cliente"}
                    </td>
                    <td className="px-6 py-4">{apt.service?.name || "N/A"}</td>
                    <td className="px-6 py-4">{apt.barber?.name || "N/A"}</td>
                    <td className="px-6 py-4">
                      {format(
                        new Date(apt.appointment_date),
                        "d MMM, yyyy, h:mm a"
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                          apt.status
                        )}`}
                      >
                        {getStatusText(apt.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      {apt.status !== "completed" &&
                        apt.status !== "cancelled" && (
                          <>
                            <button
                              onClick={() => {
                                // Cerrar todos los dropdowns antes de abrir el modal
                                setOpenDateFilter(false);
                                setOpenStatusFilter(false);
                                setOpenBarberFilter(false);
                                // Pequeño delay para asegurar que los dropdowns se cierren antes del modal
                                setTimeout(() => {
                                  setAppointmentToEdit(apt);
                                  setIsModalOpen(true);
                                }, 10);
                              }}
                              className="p-1.5 rounded-md text-gray-500 hover:bg-gray-200 hover:text-gray-800"
                              title="Editar"
                            >
                              <FiEdit className="text-xl" />
                            </button>
                            <button
                              onClick={() => handleCancel(apt.id)}
                              className="p-1.5 rounded-md text-gray-500 hover:bg-gray-200 hover:text-gray-800"
                              title="Cancelar"
                            >
                              <FiX className="text-xl" />
                            </button>
                          </>
                        )}
                      {(apt.status === "completed" ||
                        apt.status === "cancelled") && (
                        <button
                          className="p-1.5 rounded-md text-gray-500 hover:bg-gray-200 hover:text-gray-800"
                          title="Ver"
                        >
                          <FiEye className="text-xl" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav className="flex items-center justify-between p-4 border-t border-gray-200">
              <span className="text-sm font-normal text-gray-500">
                Mostrando{" "}
                <span className="font-semibold text-gray-900">
                  {startIndex + 1}
                </span>{" "}
                -{" "}
                <span className="font-semibold text-gray-900">
                  {Math.min(endIndex, filteredAppointments.length)}
                </span>{" "}
                de{" "}
                <span className="font-semibold text-gray-900">
                  {filteredAppointments.length}
                </span>
              </span>
              <ul className="inline-flex items-center -space-x-px">
                <li>
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="px-3 h-8 ml-0 leading-tight text-gray-500 bg-white border border-gray-300 rounded-l-lg hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </li>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  return (
                    <li key={pageNum}>
                      <button
                        onClick={() => setCurrentPage(pageNum)}
                        className={`px-3 h-8 leading-tight border border-gray-300 flex items-center ${
                          currentPage === pageNum
                            ? "z-10 text-primary-600 bg-primary-600/10 border-primary-600 hover:bg-primary-600/20"
                            : "text-gray-500 bg-white hover:bg-gray-100 hover:text-gray-700"
                        }`}
                      >
                        {pageNum}
                      </button>
                    </li>
                  );
                })}
                {totalPages > 5 && currentPage < totalPages - 2 && (
                  <li>
                    <span className="px-3 h-8 leading-tight text-gray-500 bg-white border border-gray-300 flex items-center">
                      ...
                    </span>
                  </li>
                )}
                <li>
                  <button
                    onClick={() =>
                      setCurrentPage(Math.min(totalPages, currentPage + 1))
                    }
                    disabled={currentPage === totalPages}
                    className="px-3 h-8 leading-tight text-gray-500 bg-white border border-gray-300 rounded-r-lg hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </li>
              </ul>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}

export default function AppointmentsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Cargando...</div>
        </div>
      }
    >
      <AppointmentsContent />
    </Suspense>
  );
}
