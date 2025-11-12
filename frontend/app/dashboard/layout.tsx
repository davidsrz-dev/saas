'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { authService } from '@/lib/auth';
import { barbershopsService } from '@/lib/barbershops';
import Sidebar from '@/components/Dashboard/Sidebar';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    checkAuthAndBarbershop();
  }, [pathname]);

  const checkAuthAndBarbershop = async () => {
    if (!authService.isAuthenticated()) {
      router.push('/login');
      return;
    }

    // Si está en la página de setup, no verificar barbería
    if (pathname === '/dashboard/setup') {
      setChecking(false);
      return;
    }

    try {
      await barbershopsService.getCurrent();
      setChecking(false);
    } catch (err: any) {
      // Si es error 401, el interceptor de axios ya maneja la redirección
      if (err.response?.status === 401) {
        return;
      }
      // Si no tiene barbería, redirigir a setup
      if (err.response?.status === 404) {
        router.push('/dashboard/setup');
      } else {
        setChecking(false);
      }
    }
  };

  if (checking) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-gray-500">Cargando...</div>
      </div>
    );
  }

  // No mostrar sidebar en la página de setup
  if (pathname === '/dashboard/setup') {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-x-hidden max-w-full">
      <Sidebar />
      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-gray-50 min-w-0 max-w-full relative">
        <div className="h-full">
          {children}
        </div>
      </main>
    </div>
  );
}

