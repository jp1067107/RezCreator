import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Dashboard } from './pages/Dashboard';
import { Editor } from './pages/Editor';
import { FileText, LogIn, Sparkles } from 'lucide-react';
import { ResumeData } from './types';

// App Router
const AppContent = () => {
  const { user, loading, signIn } = useAuth();
  const [currentView, setCurrentView] = useState<'dashboard' | 'editor'>('dashboard');
  const [editingResumeId, setEditingResumeId] = useState<string | undefined>(undefined);
  const [importedData, setImportedData] = useState<Partial<ResumeData> | undefined>(undefined);

  useEffect(() => {
    // Handle browser back button via popstate
    const handlePopState = (event: PopStateEvent) => {
      if (event.state?.view === 'dashboard') {
        setCurrentView('dashboard');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const goToEditor = (id?: string, initialData?: Partial<ResumeData>) => {
    window.history.pushState({ view: 'editor' }, '', '/editor');
    setEditingResumeId(id);
    setImportedData(initialData);
    setCurrentView('editor');
  };

  const goToDashboard = () => {
    window.history.pushState({ view: 'dashboard' }, '', '/');
    setCurrentView('dashboard');
    setEditingResumeId(undefined);
    setImportedData(undefined);
  };

  if (loading) {
    return <div className="flex h-screen items-center justify-center bg-gray-50">Carregando...</div>;
  }

  if (!user) {
    return (
      <main className="grid grid-cols-1 md:grid-cols-2 min-h-screen bg-[#f5f5f4] text-[#0a0a0a]">
        {/* Left Pane - Content */}
        <div className="flex flex-col justify-center p-8 md:p-16 lg:p-24 relative">
          <div className="absolute top-8 left-8 flex items-center gap-2 font-bold text-sm tracking-widest uppercase">
            <FileText className="w-5 h-5 text-purple-600" />
            <span>Vagas em Pauta</span>
          </div>

          <div className="max-w-xl mt-12">
            <h1 className="text-6xl md:text-[80px] lg:text-[112px] leading-[0.88] tracking-[-0.02em] font-semibold mb-8">
              Currículos<br/>que<br/>Aprovam.
            </h1>
            
            <p className="text-lg md:text-xl text-neutral-600 font-medium leading-relaxed mb-10 max-w-md">
              O padrão ouro em construção de currículos. Inteligência Artificial e design estratégico a serviço da sua carreira.
            </p>
            
            <button 
              onClick={signIn}
              className="group flex items-center gap-4 bg-[#0a0a0a] text-white rounded-full px-8 py-4 text-sm font-bold tracking-widest uppercase hover:bg-neutral-800 transition-all hover:scale-105 active:scale-100"
            >
              Criar meu Currículo
              <LogIn className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
          
          <div className="absolute bottom-8 left-8 text-xs font-semibold text-neutral-400 tracking-widest uppercase">
            © {new Date().getFullYear()} Vagas em Pauta
          </div>
        </div>

        {/* Right Pane - Visuals */}
        <div className="hidden md:flex flex-col items-center justify-center bg-white border-l border-neutral-200 relative overflow-hidden">
           {/* Abstract resume layout shapes */}
           <div className="w-[400px] h-[550px] bg-[#f5f5f4] rounded-2xl border border-neutral-200 shadow-2xl p-8 transform rotate-[-3deg] hover:rotate-0 transition-transform duration-500 flex flex-col gap-6 relative">
              
              {/* Header skeleton */}
              <div className="flex items-center gap-4 border-b border-neutral-300 pb-6">
                 <div className="w-16 h-16 bg-neutral-300 rounded-full"></div>
                 <div className="space-y-2 flex-1">
                    <div className="w-3/4 h-4 bg-neutral-800 rounded"></div>
                    <div className="w-1/2 h-3 bg-neutral-400 rounded"></div>
                 </div>
              </div>

              {/* Body skeleton */}
              <div className="space-y-4">
                 <div className="w-1/3 h-3 bg-neutral-800 rounded mb-2"></div>
                 <div className="w-full h-2 bg-neutral-300 rounded"></div>
                 <div className="w-full h-2 bg-neutral-300 rounded"></div>
                 <div className="w-4/5 h-2 bg-neutral-300 rounded"></div>
              </div>

              <div className="space-y-4 mt-4">
                 <div className="w-1/3 h-3 bg-neutral-800 rounded mb-2"></div>
                 <div className="flex gap-4">
                    <div className="w-10 h-10 bg-neutral-200 rounded"></div>
                    <div className="flex-1 space-y-2">
                      <div className="w-2/3 h-2 bg-neutral-400 rounded"></div>
                      <div className="w-full h-2 bg-neutral-200 rounded"></div>
                      <div className="w-5/6 h-2 bg-neutral-200 rounded"></div>
                    </div>
                 </div>
              </div>
              
              {/* Small floating badge */}
              <div className="absolute -right-6 top-1/4 bg-purple-600 text-white text-[10px] font-bold tracking-widest uppercase px-4 py-2 rounded-full transform rotate-[12deg] shadow-xl flex items-center gap-1.5 border-2 border-white">
                 <Sparkles className="w-3 h-3" />
                 IA Otimizado
              </div>
           </div>

           <div className="absolute right-0 top-0 h-full flex items-center pr-4">
             <div className="writing-vertical-rl transform rotate-180 text-[11px] uppercase tracking-[0.14em] text-neutral-300 font-semibold">
               Design Sistemático • Estrutura Validada
             </div>
           </div>
        </div>
      </main>
    );
  }

  if (currentView === 'editor') {
    return <Editor resumeId={editingResumeId} importedData={importedData} onBack={goToDashboard} />;
  }

  return <Dashboard onEditResume={goToEditor} />;
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
