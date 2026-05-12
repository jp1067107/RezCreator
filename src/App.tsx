import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Dashboard } from './pages/Dashboard';
import { Editor } from './pages/Editor';
import { FileText, LogIn } from 'lucide-react';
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
      <div className="flex flex-col items-center justify-center h-screen bg-gray-50 px-4 text-center">
        <div className="mb-8 p-4 bg-white rounded-full shadow-sm border border-gray-100">
           <FileText className="w-12 h-12 text-indigo-600" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-4 tracking-tight">CV Master B2B</h1>
        <p className="text-gray-500 max-w-md mx-auto mb-8 text-lg">
          A plataforma definitiva para consultores de carreira gerenciarem, otimizarem e exportarem currículos perfeitos usando Inteligência Artificial.
        </p>
        <button 
          onClick={signIn}
          className="flex items-center gap-2 bg-indigo-600 text-white rounded-lg px-6 py-3 font-semibold hover:bg-indigo-700 transition shadow-sm"
        >
          <LogIn className="w-5 h-5"/>
          Entrar com Google
        </button>
      </div>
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
