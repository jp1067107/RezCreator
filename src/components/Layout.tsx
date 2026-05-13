import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, FileText, CreditCard, Menu, Sparkles } from 'lucide-react';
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
    <div className="flex h-screen bg-[#fcfcfc] text-[#111] font-sans flex-col md:flex-row">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex w-64 bg-white border-r border-neutral-200 flex-col py-6">
        <div className="px-6 pb-6 border-b border-neutral-100 flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-[#111] flex items-center justify-center">
            <FileText className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-[17px] font-bold text-neutral-900 tracking-tight">
            Vagas em Pauta
          </h1>
        </div>
        <nav className="flex-1 px-4 py-6 space-y-1">
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-sm font-semibold rounded-lg bg-neutral-100 text-neutral-900 transition">
            <FileText className="w-4 h-4" />
            Meus Currículos
          </a>
        </nav>
        <div className="px-4 pt-6 border-t border-neutral-100 mt-auto">
          <div className="mb-4 px-3">
             <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold mb-1">Conta Logada</p>
             <p className="text-sm font-medium text-neutral-900 truncate">{userProfile?.email}</p>
          </div>
          <button 
            onClick={signOut}
            className="flex items-center gap-3 px-3 py-2 w-full text-sm font-semibold text-neutral-500 rounded-lg hover:bg-neutral-100 hover:text-neutral-900 transition"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Mobile Header */}
        <header className="md:hidden bg-white border-b border-neutral-200 p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-[#111] flex items-center justify-center">
              <FileText className="w-3 h-3 text-white" />
            </div>
            <h1 className="text-base font-bold text-neutral-900">Vagas em Pauta</h1>
          </div>
          <button 
            onClick={signOut}
            className="text-neutral-500 text-sm font-semibold hover:text-neutral-900 flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </header>

        {/* Topbar for Desktop */}
        <header className="hidden md:flex bg-[#fcfcfc] px-8 py-10 items-end justify-between">
          <h2 className="text-[32px] leading-none font-bold text-neutral-900 tracking-tight">{title}</h2>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-auto px-4 md:px-8 pb-12">
          {children}
        </div>
      </main>
    </div>
  );
};
