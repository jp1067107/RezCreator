import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../services/firebaseService';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ResumeData } from '../types';
import { Layout } from '../components/Layout';
import { ArrowLeft, Save, Sparkles, Download } from 'lucide-react';
import { importResumeFromText, extractKeywordsFromResume } from '../services/aiService';
import { v4 as uuidv4 } from 'uuid';
import html2canvas from 'html2canvas-pro';
import jsPDF from 'jspdf';
import { ResumeForm } from '../components/ResumeForm';
import { ResumePreview } from '../components/ResumePreview';

const initialData: Omit<ResumeData, 'id' | 'userId' | 'createdAt' | 'updatedAt'> = {
  title: 'Meu Novo Currículo',
  templateType: 'modern',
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
      const keywords = await extractKeywordsFromResume(resume.data ? resume.data : resume);
      setResume(prev => ({ ...prev, keywords }));
    } catch (e) {
      console.error(e);
    }
  };

  const downloadPDF = async () => {
    if (userProfile?.subscriptionStatus !== 'active') {
      alert("Exportação em PDF é uma funcionalidade do plano Pro. Por favor, faça um upgrade no Dashboard.");
      return;
    }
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
    <div className="flex h-screen bg-gray-100 flex-col overflow-hidden">
      {/* Top Header */}
      <header className="bg-white border-b px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <input 
            type="text" 
            className="text-lg font-bold text-gray-900 bg-transparent border-none focus:ring-0 w-64 px-0"
            value={resume.title}
            onChange={e => setResume({ ...resume, title: e.target.value })}
            placeholder="Nome do Currículo"
          />
        </div>
        <div className="flex items-center gap-3">
          <button 
             onClick={parseKeywordsForPreview}
             className="hidden md:flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded hover:bg-amber-100 transition"
             title="Destacar palavras-chave automaticamente para sistemas ATS (Applicant Tracking Systems)."
          >
            <Sparkles className="w-4 h-4" />
            Análise ATS
          </button>
          <button 
            onClick={downloadPDF}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Baixar PDF</span>
          </button>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? '...' : <span className="hidden sm:inline">Salvar</span>}
          </button>
        </div>
      </header>

      {/* Main split view */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Form View */}
        <div className="w-full md:w-1/2 flex-1 overflow-auto bg-gray-50/50">
          <ResumeForm resume={resume as any} onChange={(updates) => setResume(prev => ({ ...prev, ...updates }))} />
        </div>
        
        {/* Preview View */}
        <div className="w-full md:w-1/2 flex-1 overflow-auto bg-gray-50 border-t md:border-t-0 md:border-l border-gray-200 p-4 sm:p-8 flex items-start justify-center">
          <ResumePreview resume={resume as any} />
        </div>
      </div>
    </div>
  );
};
