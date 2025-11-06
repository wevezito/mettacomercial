"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  DollarSign,
  Settings
} from "lucide-react";

const navigation = [
  {
    name: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    name: "Recebimentos",
    href: "/recebimentos",
    icon: DollarSign,
  },
  {
    name: "Admin",
    href: "/admin",
    icon: Settings,
  },
];

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
  isMobileOpen: boolean;
  onMobileToggle: () => void;
}

export function Sidebar({ isCollapsed, onToggle, isMobileOpen, onMobileToggle }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Overlay para mobile */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onMobileToggle}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        "fixed lg:relative inset-y-0 left-0 z-50 flex h-full flex-col bg-gray-900 transition-all duration-300",
        isCollapsed && !isMobileOpen ? "w-16" : "w-64",
        isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        {/* Logo e Botão de Recolhimento */}
        <div className="flex h-16 items-center justify-between border-b border-gray-700 px-4 lg:px-6">
          {(!isCollapsed || isMobileOpen) && (
            <div className="flex items-center">
              <div className="relative h-10 lg:h-12 w-auto">
                <Image
                  src="/logo.png"
                  alt="Metta Assessoria"
                  width={120}
                  height={100}
                  className="object-contain"
                  style={{ width: 'auto', height: '100%' }}
                />
              </div>
            </div>
          )}
          
          <div className="flex items-center gap-2">
            {/* Botão de fechar em mobile */}
            <Button
              variant="ghost"
              size="sm"
              onClick={onMobileToggle}
              className="lg:hidden h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-gray-800"
            >
              <X className="h-4 w-4" />
            </Button>
            
            {/* Botão de recolher (desktop) */}
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggle}
              className="hidden lg:flex h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-gray-800"
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            
            if (isCollapsed && !isMobileOpen) {
              return (
                <Link key={item.name} href={item.href} onClick={onMobileToggle}>
                  <Button
                    variant={isActive ? "default" : "ghost"}
                    className={cn(
                      "h-10 w-10 p-0",
                      isActive
                        ? "bg-primary text-white hover:bg-primary/90"
                        : "text-gray-300 hover:bg-gray-800 hover:text-white"
                    )}
                    title={item.name}
                  >
                    <item.icon className="h-4 w-4" />
                  </Button>
                </Link>
              );
            }

            return (
              <Link key={item.name} href={item.href} onClick={onMobileToggle}>
                <Button
                  variant={isActive ? "default" : "ghost"}
                  className={cn(
                    "w-full justify-start gap-3 px-3 py-2 text-sm font-medium",
                    isActive
                      ? "bg-primary text-white hover:bg-primary/90"
                      : "text-gray-300 hover:bg-gray-800 hover:text-white"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Button>
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
