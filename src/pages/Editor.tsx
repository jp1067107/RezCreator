import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../services/firebaseService';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ResumeData } from '../types';
import { Layout } from '../components/Layout';
import { ArrowLeft, Save, Sparkles, Download } from 'lucide-react';
import { extractKeywordsFromResume, editResumeWithAI } from '../services/aiService';
import { v4 as uuidv4 } from 'uuid';
import html2canvas from 'html2canvas-pro';
import jsPDF from 'jspdf';
import { ResumeForm } from '../components/ResumeForm';
import { ResumePreview } from '../components/ResumePreview';

const initialData: Omit<ResumeData, 'id' | 'userId' | 'createdAt' | 'updatedAt'> = {
  title: 'Meu Novo Currículo',
  templateType: 'executivo',
  personalInfo: { fullName: '', email: '', phone: '', location: '', jobTitle: '' },
  summary: '',
  experiences: [],
  education: [],
  skills: [],
  courses: [],
  keywords: [],
};

export const Editor: React.FC<{
  resumeId?: string;
  importedData?: Partial<ResumeData>;
  onBack: () => void;
}> = ({ resumeId, importedData, onBack }) => {
  const { userProfile } = useAuth();
  const [resume, setResume] = useState<Omit<ResumeData, 'userId'>>({ ...initialData, ...importedData } as any);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // States for Remake with AI
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isProcessingAI, setIsProcessingAI] = useState(false);

  useEffect(() => {
    if (resumeId) {
      loadResume();
    }
  }, [resumeId]);

  const loadResume = async () => {
    try {
      setLoading(true);
      const docSnap = await getDoc(doc(db, 'resumes', resumeId!));
      if (docSnap.exists()) {
        const data = docSnap.data() as ResumeData;
        setResume(data);
      } else {
        alert("Currículo não encontrado");
        onBack();
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, `resumes/${resumeId}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!userProfile?.id) return;
    try {
      setSaving(true);
      const idToSave = resumeId || uuidv4();
      const now = Date.now();
      
      const payload: ResumeData = {
        ...(resume as ResumeData),
        userId: userProfile.id,
        createdAt: resume.createdAt || now,
        updatedAt: now,
      };

      await setDoc(doc(db, 'resumes', idToSave), payload);
      alert('Salvo com sucesso!');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `resumes/${resumeId}`);
    } finally {
      setSaving(false);
    }
  };

  const parseKeywordsForPreview = async () => {
    try {
      const keywords = await extractKeywordsFromResume(resume);
      setResume(prev => ({ ...prev, keywords }));
    } catch (e) {
      console.error(e);
    }
  };

  const handleEditWithAI = async () => {
    if (!aiPrompt.trim()) return;
    try {
      setIsProcessingAI(true);
      const updatedData = await editResumeWithAI(resume, aiPrompt);
      setResume(prev => ({ ...prev, ...updatedData }));
      setShowAIAssistant(false);
      setAiPrompt("");
    } catch (e: any) {
      alert(e.message || "Erro ao processar com IA.");
    } finally {
      setIsProcessingAI(false);
    }
  };

  const downloadPDF = async () => {
    const element = document.getElementById('pdf-preview-container');
    if (!element) return;
    
    try {
      // Create high res canvas
      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${resume.title || 'Curriculo'}.pdf`);
    } catch (e) {
      console.error("PDF generation failed", e);
    }
  };

  if (loading) {
     return <Layout title="Carregando"><div className="p-8">Carregando...</div></Layout>;
  }

  return (
    <div className="flex h-screen bg-[#fcfcfc] flex-col overflow-hidden font-sans">
      {/* Top Header */}
      <header className="bg-white border-b border-neutral-200 px-6 py-4 flex items-center justify-between shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 text-neutral-500 hover:bg-neutral-100 rounded-lg transition" title="Voltar ao Dashboard">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="h-6 w-[1px] bg-neutral-200"></div>
          <input 
            type="text" 
            className="text-xl font-bold tracking-tight text-neutral-900 bg-transparent border-none focus:ring-0 w-64 px-2 py-1 placeholder:text-neutral-300 rounded hover:bg-neutral-50 transition"
            value={resume.title}
            onChange={e => setResume({ ...resume, title: e.target.value })}
            placeholder="Nome do Currículo"
          />
        </div>
        <div className="flex items-center gap-2 md:gap-3 overflow-x-auto no-scrollbar">
          <button 
             onClick={() => setShowAIAssistant(true)}
             className="flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-purple-700 bg-purple-50 border border-purple-100 rounded-lg hover:bg-purple-100 transition shadow-sm whitespace-nowrap"
             title="Dar instruções para a IA reescrever ou ajustar seu currículo todo de uma vez."
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline">IA Assistente</span>
          </button>
          <button 
             onClick={parseKeywordsForPreview}
             className="hidden md:flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-amber-700 bg-amber-50 border border-amber-100 rounded-lg hover:bg-amber-100 transition shadow-sm whitespace-nowrap"
             title="Destacar palavras-chave automaticamente para sistemas ATS (Applicant Tracking Systems)."
          >
            <Sparkles className="w-4 h-4" />
            Destaques ATS
          </button>
          <button 
            onClick={downloadPDF}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-neutral-700 bg-white border border-neutral-200 rounded-lg hover:bg-neutral-50 transition shadow-sm whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Baixar PDF</span>
          </button>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-[#111] rounded-lg hover:bg-neutral-800 transition shadow-sm disabled:opacity-50 whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            {saving ? '...' : <span className="hidden sm:inline">Salvar</span>}
          </button>
        </div>
      </header>

      {/* Main split view */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Form View */}
        <div className="w-full md:w-1/2 flex-1 overflow-auto bg-white">
          <ResumeForm resume={resume as any} onChange={(updates) => setResume(prev => ({ ...prev, ...updates }))} />
        </div>
        
        {/* Preview View */}
        <div className="w-full md:w-1/2 flex-1 overflow-auto bg-neutral-100/80 border-t md:border-t-0 md:border-l border-neutral-200 p-4 sm:p-8 flex items-start justify-center">
          <ResumePreview resume={resume as any} />
        </div>
      </div>

      {/* AI Assistant Modal */}
      {showAIAssistant && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-neutral-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-neutral-100">
              <h2 className="text-xl font-bold text-neutral-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                Refazer Currículo com IA
              </h2>
              <p className="text-sm text-neutral-500 mt-1">Como você gostaria de transformar o currículo atual?</p>
            </div>
            <div className="p-6">
              <textarea
                value={aiPrompt}
                onChange={e => setAiPrompt(e.target.value)}
                placeholder="Ex: Traduza tudo para o inglês, foque em vagas de Desenvolvedor Frontend Sênior e destaque minhas habilidades em React."
                className="w-full h-32 p-3 text-sm border border-neutral-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition resize-none"
              />
            </div>
            <div className="p-6 border-t border-neutral-100 bg-neutral-50 flex justify-end gap-3 rounded-b-2xl">
              <button 
                onClick={() => setShowAIAssistant(false)}
                className="px-4 py-2 text-sm font-semibold text-neutral-700 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 disabled:opacity-50 transition"
                disabled={isProcessingAI}
              >
                Cancelar
              </button>
              <button 
                onClick={handleEditWithAI}
                className="px-4 py-2 text-sm font-semibold text-white bg-purple-600 rounded-lg hover:bg-purple-700 disabled:opacity-50 transition flex items-center gap-2"
                disabled={isProcessingAI || !aiPrompt.trim()}
              >
                {isProcessingAI ? 'Processando IA...' : 'Refazer Agora'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
