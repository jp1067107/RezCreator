import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, FileText, CreditCard, Menu } from 'lucide-react';
import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge, twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const Layout: React.FC<{
  children: React.ReactNode;
  title: string;
}> = ({ children, title }) => {
  const { userProfile, signOut } = useAuth();
  
  const handleUpgrade = async () => {
    if (userProfile?.subscriptionStatus === 'active') {
       alert('Sua assinatura já está ativa! Para gerenciar, acesse o painel da Cakto ou contate o suporte.');
    } else {
       const checkoutUrl = import.meta.env.VITE_CAKTO_CHECKOUT_URL;
       if (checkoutUrl) {
         // Optionally append user email to prefill the checkout if Cakto supports it
         const url = new URL(checkoutUrl);
         url.searchParams.append('email', userProfile?.email || '');
         window.location.href = url.toString();
       } else {
         alert('URL de checkout da Cakto não configurada (.env VITE_CAKTO_CHECKOUT_URL).');
       }
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 flex-col md:flex-row">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex w-64 bg-white border-r flex-col">
        <div className="p-6 border-b">
          <h1 className="text-xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-600" />
            CV Master
          </h1>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          <a href="#" className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md bg-indigo-50 text-indigo-700">
            <FileText className="w-5 h-5" />
            Meus Currículos
          </a>
        </nav>
        <div className="p-4 border-t">
          {userProfile?.subscriptionStatus === 'active' ? (
            <div className="mb-4 p-3 bg-green-50 text-green-800 rounded-md text-sm border border-green-200">
              <p className="font-medium">Plano Pro Ativo</p>
              <button onClick={handleUpgrade} className="mt-2 text-xs font-medium underline">Gerenciar Assinatura</button>
            </div>
          ) : (
             <div className="mb-4 p-3 bg-gray-100 rounded-md text-sm border border-gray-200">
              <p className="font-medium text-gray-700">Plano Grátis</p>
              <button onClick={handleUpgrade} className="mt-2 flex w-full justify-center items-center gap-2 bg-indigo-600 text-white rounded px-2 py-1.5 text-xs font-semibold hover:bg-indigo-700 transition">
                 <CreditCard className="w-3 h-3"/>
                 Fazer Upgrade
              </button>
            </div>
          )}
          <button 
            onClick={signOut}
            className="flex items-center gap-3 px-3 py-2 w-full text-sm font-medium text-gray-600 rounded-md hover:bg-gray-100 transition"
          >
            <LogOut className="w-5 h-5" />
            Sair
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="md:hidden bg-white border-b p-4 flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            CV Master
          </h1>
          <button className="text-gray-500">
            <Menu className="w-6 h-6" />
          </button>
        </header>

        {/* Topbar for Desktop */}
        <header className="hidden md:flex bg-white border-b px-8 py-5 items-center justify-between">
          <h2 className="text-2xl font-semibold text-gray-800">{title}</h2>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
};
