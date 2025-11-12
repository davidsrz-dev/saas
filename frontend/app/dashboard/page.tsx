"use client";

import { useEffect, useState } from "react";
import { appointmentsService, Appointment } from "@/lib/appointments";
import {
  format,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  isToday as isTodayDate,
  parseISO,
} from "date-fns";
import { es } from "date-fns/locale";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface DashboardStats {
  todayRevenue: number;
  todayAppointments: number;
  totalSlots: number;
  walkInsToday: number;
  nextAppointment: Appointment | null;
  todaySchedule: Appointment[];
  weeklyRevenue: number;
  weeklyRevenueData: { day: string; revenue: number }[];
}

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(
    format(new Date(), "yyyy-MM-dd")
  );

  useEffect(() => {
    fetchDashboardStats();
  }, [selectedDate]);

  const fetchDashboardStats = async () => {
    try {
      // Parsear la fecha correctamente para evitar problemas de zona horaria
      const today = parseISO(selectedDate);
      const startOfToday = startOfDay(today);
      const endOfToday = endOfDay(today);
      const startOfWeekDate = startOfWeek(today, { weekStartsOn: 1 });
      const endOfWeekDate = endOfWeek(today, { weekStartsOn: 1 });

      // Obtener todas las citas
      const allAppointments = await appointmentsService.getAll({
        start_date: startOfWeekDate.toISOString(),
        end_date: endOfWeekDate.toISOString(),
      });

      // Filtrar citas del día (incluyendo todas, incluso canceladas para mostrar en la agenda)
      const todayAppointments = allAppointments.filter((apt: Appointment) => {
        const aptDate = parseISO(apt.appointment_date);
        return aptDate >= startOfToday && aptDate <= endOfToday;
      });

      // Calcular ingresos del día (solo citas completadas)
      const todayRevenue = todayAppointments
        .filter((apt: Appointment) => apt.status === "completed")
        .reduce((sum: number, apt: Appointment) => sum + (apt.price || 0), 0);

      // Ordenar citas del día por hora
      const sortedTodaySchedule = [...todayAppointments].sort((a, b) => {
        return (
          new Date(a.appointment_date).getTime() -
          new Date(b.appointment_date).getTime()
        );
      });

      // Encontrar próxima cita
      const now = new Date();
      const upcomingAppointments = allAppointments
        .filter((apt: Appointment) => {
          const aptDate = parseISO(apt.appointment_date);
          return (
            aptDate > now &&
            (apt.status === "pending" || apt.status === "confirmed")
          );
        })
        .sort((a, b) => {
          return (
            new Date(a.appointment_date).getTime() -
            new Date(b.appointment_date).getTime()
          );
        });

      const nextAppointment =
        upcomingAppointments.length > 0 ? upcomingAppointments[0] : null;

      // Calcular ingresos semanales
      const weeklyRevenueData = [];
      const daysOfWeek = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

      for (let i = 0; i < 7; i++) {
        const dayDate = new Date(startOfWeekDate);
        dayDate.setDate(dayDate.getDate() + i);
        const dayStart = startOfDay(dayDate);
        const dayEnd = endOfDay(dayDate);

        const dayAppointments = allAppointments.filter((apt: Appointment) => {
          const aptDate = parseISO(apt.appointment_date);
          return (
            aptDate >= dayStart &&
            aptDate <= dayEnd &&
            apt.status === "completed"
          );
        });

        const dayRevenue = dayAppointments.reduce(
          (sum: number, apt: Appointment) => sum + (apt.price || 0),
          0
        );

        weeklyRevenueData.push({
          day: daysOfWeek[i],
          revenue: dayRevenue,
        });
      }

      const weeklyRevenue = weeklyRevenueData.reduce(
        (sum, day) => sum + day.revenue,
        0
      );

      // Calcular porcentaje de ocupación (asumiendo 25 slots disponibles por día)
      const totalSlots = 25;
      const bookedSlots = todayAppointments.length;
      const bookingPercentage =
        totalSlots > 0 ? Math.round((bookedSlots / totalSlots) * 100) : 0;

      setStats({
        todayRevenue,
        todayAppointments: bookedSlots,
        totalSlots,
        walkInsToday: 0, // Por ahora 0, se puede calcular después
        nextAppointment,
        todaySchedule: sortedTodaySchedule,
        weeklyRevenue,
        weeklyRevenueData,
      });
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-500";
      case "confirmed":
        return "bg-blue-500";
      case "pending":
        return "bg-yellow-500";
      case "cancelled":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const formatTime = (dateString: string) => {
    return format(parseISO(dateString), "hh:mm a");
  };

  const getMaxRevenue = () => {
    if (!stats?.weeklyRevenueData.length) return 100;
    return Math.max(...stats.weeklyRevenueData.map((d) => d.revenue), 100);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">Dashboard</h2>
        <div className="flex items-center gap-4">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="h-10 px-3 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Today's Revenue */}
        <div className="flex flex-col gap-2 rounded-xl p-6 bg-white border border-gray-200 shadow-sm">
          <p className="text-gray-500 text-sm font-medium">Ingresos de Hoy</p>
          <p className="text-gray-900 tracking-tight text-3xl font-bold">
            ${stats?.todayRevenue.toLocaleString() || "0"}
          </p>
          <p className="text-green-600 text-sm font-medium">
            {stats?.todayRevenue && stats.todayRevenue > 0
              ? "+5.2% vs ayer"
              : "Sin ingresos hoy"}
          </p>
        </div>

        {/* Appointments */}
        <div className="flex flex-col gap-2 rounded-xl p-6 bg-white border border-gray-200 shadow-sm">
          <p className="text-gray-500 text-sm font-medium">Citas</p>
          <p className="text-gray-900 tracking-tight text-3xl font-bold">
            {stats?.todayAppointments || 0} / {stats?.totalSlots || 25}
          </p>
          <p className="text-gray-500 text-sm font-medium">
            {stats?.totalSlots
              ? Math.round((stats.todayAppointments / stats.totalSlots) * 100)
              : 0}
            % ocupado
          </p>
        </div>

        {/* Walk-ins */}
        <div className="flex flex-col gap-2 rounded-xl p-6 bg-white border border-gray-200 shadow-sm">
          <p className="text-gray-500 text-sm font-medium">Walk-ins Hoy</p>
          <p className="text-gray-900 tracking-tight text-3xl font-bold">
            {stats?.walkInsToday || 0}
          </p>
          <p className="text-gray-500 text-sm font-medium"> </p>
        </div>

        {/* Next Appointment */}
        <div className="flex flex-col gap-2 rounded-xl p-6 bg-white border border-gray-200 shadow-sm">
          <p className="text-gray-500 text-sm font-medium">Próxima Cita</p>
          <p className="text-gray-900 tracking-tight text-3xl font-bold">
            {stats?.nextAppointment
              ? formatTime(stats.nextAppointment.appointment_date)
              : "N/A"}
          </p>
          <p className="text-gray-500 text-sm font-medium">
            {stats?.nextAppointment?.client_name ||
              stats?.nextAppointment?.client?.name ||
              ""}
          </p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule */}
        <div className="lg:col-span-2 flex flex-col gap-4 rounded-xl p-6 bg-white border border-gray-200 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">
            {isTodayDate(parseISO(selectedDate))
              ? "Agenda de Hoy"
              : `Agenda del ${format(
                  parseISO(selectedDate),
                  "d 'de' MMMM, yyyy",
                  { locale: es }
                )}`}
          </h2>
          <div className="flex flex-col divide-y divide-gray-200">
            {stats?.todaySchedule && stats.todaySchedule.length > 0 ? (
              stats.todaySchedule.map((appointment) => (
                <div
                  key={appointment.id}
                  className="flex items-center justify-between py-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 w-24">
                      <div
                        className={`size-2 rounded-full ${getStatusColor(
                          appointment.status
                        )}`}
                      ></div>
                      <p className="font-semibold text-sm text-gray-900">
                        {formatTime(appointment.appointment_date)}
                      </p>
                    </div>
                    <div className="flex flex-col">
                      <p className="font-semibold text-sm text-gray-900">
                        {appointment.client_name ||
                          appointment.client?.name ||
                          "Cliente sin nombre"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {appointment.service?.name || "Servicio"} -{" "}
                        {appointment.barber?.name || "Barbero"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => router.push("/dashboard/appointments")}
                    className="text-gray-500 hover:text-primary-600"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                    </svg>
                  </button>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-gray-500">
                {isTodayDate(parseISO(selectedDate))
                  ? "No hay citas programadas para hoy"
                  : `No hay citas programadas para el ${format(
                      parseISO(selectedDate),
                      "d 'de' MMMM, yyyy",
                      { locale: es }
                    )}`}
              </div>
            )}
            {stats?.todaySchedule && stats.todaySchedule.length > 0 && (
              <div className="pt-4 text-center">
                <Link
                  href="/dashboard/appointments"
                  className="text-primary-600 text-sm font-semibold hover:underline"
                >
                  Ver Todas las Citas
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Weekly Revenue Chart */}
        <div className="flex flex-col gap-4 rounded-xl p-6 bg-white border border-gray-200 shadow-sm">
          <p className="text-gray-900 text-lg font-bold">Ingresos Semanales</p>
          <p className="text-gray-900 tracking-tight text-3xl font-bold">
            ${stats?.weeklyRevenue.toLocaleString() || "0"}
          </p>
          <div className="flex gap-1.5 items-center">
            <p className="text-gray-500 text-sm font-normal">Últimos 7 días</p>
            <p className="text-green-600 text-sm font-medium">+12.5%</p>
          </div>
          <div className="grid min-h-[180px] grid-flow-col gap-4 grid-rows-[1fr_auto] items-end justify-items-center pt-4">
            {stats?.weeklyRevenueData.map((day, index) => {
              const maxRevenue = getMaxRevenue();
              const height =
                maxRevenue > 0 ? (day.revenue / maxRevenue) * 100 : 0;
              const today = new Date();
              const currentDayIndex =
                today.getDay() === 0 ? 6 : today.getDay() - 1; // Ajustar domingo a índice 6
              const isCurrentDay =
                index === currentDayIndex &&
                isTodayDate(new Date(selectedDate));
              return (
                <div
                  key={day.day}
                  className="flex flex-col items-center gap-2 w-full"
                >
                  <div
                    className={`w-full rounded-t ${
                      isCurrentDay ? "bg-primary-600" : "bg-primary-200"
                    }`}
                    style={{ height: `${Math.max(height, 5)}%` }}
                  ></div>
                  <p
                    className={`text-xs font-bold ${
                      isCurrentDay ? "text-primary-600" : "text-gray-500"
                    }`}
                  >
                    {day.day}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
