"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";

interface LayoutWithSidebarProps {
  children: React.ReactNode;
}

export function LayoutWithSidebar({ children }: LayoutWithSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  const toggleMobileSidebar = () => {
    setIsMobileOpen(!isMobileOpen);
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar 
        isCollapsed={isCollapsed} 
        onToggle={toggleSidebar}
        isMobileOpen={isMobileOpen}
        onMobileToggle={toggleMobileSidebar}
      />
      
      {/* Botão de menu mobile */}
      <Button
        variant="ghost"
        size="sm"
        onClick={toggleMobileSidebar}
        className="lg:hidden fixed top-4 left-4 z-30 h-10 w-10 p-0 bg-gray-900 text-white hover:bg-gray-800"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <main className="flex-1 overflow-auto lg:ml-0">
        <div className="p-4 sm:p-6 pt-14 lg:pt-6">
          {children}
        </div>
      </main>
    </div>
  );
}