'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authService } from '@/lib/auth';
import { barbershopsService, BarberShop } from '@/lib/barbershops';
import { 
  FiHome,
  FiCalendar, 
  FiUsers, 
  FiPackage, 
  FiUser, 
  FiSettings,
  FiHelpCircle,
  FiLogOut,
  FiPlus
} from 'react-icons/fi';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: FiHome },
  { name: 'Appointments', href: '/dashboard/appointments', icon: FiCalendar },
  { name: 'Barbers', href: '/dashboard/barbers', icon: FiUsers },
  { name: 'Services', href: '/dashboard/services', icon: FiPackage },
  { name: 'Clients', href: '/dashboard/clients', icon: FiUser },
  { name: 'Settings', href: '/dashboard/settings', icon: FiSettings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [barbershop, setBarbershop] = useState<BarberShop | null>(null);

  useEffect(() => {
    fetchBarbershop();
  }, []);

  const fetchBarbershop = async () => {
    try {
      const data = await barbershopsService.getCurrent();
      setBarbershop(data);
    } catch (error) {
      console.error('Error fetching barbershop:', error);
    }
  };

  const handleLogout = () => {
    authService.logout();
    router.push('/login');
  };

  const handleNewAppointment = () => {
    router.push('/dashboard/appointments?new=true');
  };

  return (
    <aside className="flex w-64 flex-col border-r border-gray-200 bg-white p-4">
      <div className="flex flex-col justify-between h-full">
        <div className="flex flex-col gap-6">
          {/* Company Logo and Name */}
          <div className="flex items-center gap-3 px-3">
            <div className="bg-amber-200 aspect-square rounded-full size-10 flex items-center justify-center">
              <span className="text-amber-800 font-bold text-lg">X</span>
            </div>
            <div className="flex flex-col">
              <h1 className="text-gray-900 text-base font-semibold leading-normal">
                {barbershop?.name || 'Barbería'}
              </h1>
              <p className="text-gray-500 text-sm font-normal leading-normal">Management</p>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav className="flex flex-col gap-2">
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-primary-600/10 text-primary-600'
                      : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <Icon className="text-lg" />
                  <p className={`text-sm leading-normal ${isActive ? 'font-semibold' : 'font-medium'}`}>
                    {item.name}
                  </p>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-2">
          {/* New Appointment Button */}
          <button
            onClick={handleNewAppointment}
            className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary-600 text-white text-sm font-bold leading-normal tracking-[0.015em] hover:bg-primary-700 transition-colors"
          >
            <FiPlus className="mr-2" />
            <span className="truncate">New Appointment</span>
          </button>

          {/* Help and Logout */}
          <div className="flex flex-col gap-1 border-t border-gray-200 pt-2">
            <Link
              href="/dashboard/help"
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-900 transition-colors"
            >
              <FiHelpCircle className="text-lg" />
              <p className="text-sm font-medium leading-normal">Help</p>
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-900 transition-colors text-left"
            >
              <FiLogOut className="text-lg" />
              <p className="text-sm font-medium leading-normal">Logout</p>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

