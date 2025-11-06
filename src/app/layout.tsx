import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { LayoutWithSidebar } from "@/components/layout/LayoutWithSidebar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Metta Assessoria - Sistema de Gestão",
  description: "Sistema interno de gestão comercial e operacional da Metta Assessoria",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        <LayoutWithSidebar>
          {children}
        </LayoutWithSidebar>
        <Toaster />
      </body>
    </html>
  );
}
