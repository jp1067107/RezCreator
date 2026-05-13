import React, { useEffect, useState } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, getDocs, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../services/firebaseService';
import { ResumeData } from '../types';
import { Plus, Upload, Trash2, Edit, FileDown, Copy, Sparkles } from 'lucide-react';
import { importResumeFromFiles, editResumeWithAI } from '../services/aiService';
import { v4 as uuidv4 } from 'uuid';

export const Dashboard: React.FC<{
  onEditResume: (resumeId?: string, initialData?: Partial<ResumeData>) => void;
}> = ({ onEditResume }) => {
  const { userProfile } = useAuth();
  const [resumes, setResumes] = useState<ResumeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [importingFiles, setImportingFiles] = useState<File[]>([]);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  
  const [showRemakeDialog, setShowRemakeDialog] = useState<ResumeData | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isProcessingAI, setIsProcessingAI] = useState(false);

  useEffect(() => {
    fetchResumes();
  }, [userProfile]);

  const fetchResumes = async () => {
    if (!userProfile?.id) return;
    try {
      setLoading(true);
      const q = query(collection(db, 'resumes'), where('userId', '==', userProfile.id));
      const querySnapshot = await getDocs(q);
      const fetched: ResumeData[] = [];
      querySnapshot.forEach((doc) => {
        fetched.push({ id: doc.id, ...doc.data() } as ResumeData);
      });
      // Sort in memory to avoid needing composite index just yet (optional based on size)
      fetched.sort((a, b) => b.updatedAt - a.createdAt);
      setResumes(fetched);
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, 'resumes');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm('Tem certeza que deseja deletar este currículo?')) return;
    try {
      await deleteDoc(doc(db, 'resumes', id));
      setResumes(resumes.filter(r => r.id !== id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `resumes/${id}`);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        // use canvas to compress image or just return base64
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200;
          let scaleSize = 1;
          if (img.width > MAX_WIDTH) {
            scaleSize = MAX_WIDTH / img.width;
          }
          canvas.width = img.width * scaleSize;
          canvas.height = img.height * scaleSize;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.7); // compress to 70%
          resolve(dataUrl.split(',')[1]); // return only base64 data
        };
        img.onerror = () => reject(new Error('Image load error'));
        img.src = reader.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleImport = async () => {
    if (importingFiles.length === 0) return;
    setIsImporting(true);
    
    try {
      // Lazy load pdfjs
      const pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
      
      let allText = '';
      const base64Images: { mimeType: string, data: string }[] = [];

      for (const file of importingFiles) {
        if (file.type === 'application/pdf') {
          const arrayBuffer = await file.arrayBuffer();
          const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            allText += content.items.map((item: any) => item.str).join(' ') + '\\n';
          }
        } else if (file.type.startsWith('image/')) {
          const b64 = await fileToBase64(file);
          base64Images.push({ mimeType: 'image/jpeg', data: b64 });
        }
      }

      const { importResumeFromFiles } = await import('../services/aiService');
      const extractedData = await importResumeFromFiles(allText, base64Images);
      
      setShowImportDialog(false);
      setImportingFiles([]);
      onEditResume(undefined, extractedData);
    } catch (e) {
      alert('Erro ao importar. Verifique o console.');
      console.error(e);
    } finally {
      setIsImporting(false);
    }
  };

  const handleDuplicateWithAI = async () => {
    if (!showRemakeDialog || !aiPrompt.trim()) return;
    
    if (resumes.length >= 3) {
      alert('O limite é de 3 currículos por conta. Por favor, apague algum para criar um novo.');
      setShowRemakeDialog(null);
      setAiPrompt("");
      return;
    }

    try {
      setIsProcessingAI(true);
      const updatedData = await editResumeWithAI(showRemakeDialog, aiPrompt);
      const newResumeData: Partial<ResumeData> = {
        ...showRemakeDialog,
        ...updatedData,
        id: undefined, 
        userId: userProfile?.id,
        title: updatedData.title || `${showRemakeDialog.title} (Revisado)`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      // We open it directly in the editor, allowing user to save it as new
      onEditResume(undefined, newResumeData);
      setShowRemakeDialog(null);
      setAiPrompt("");
    } catch (e: any) {
      alert(e.message || "Erro ao gerar versão com IA.");
    } finally {
      setIsProcessingAI(false);
    }
  };

  return (
    <Layout title="Meus Currículos">
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <button 
          onClick={() => {
            if (resumes.length >= 3) {
              alert('O limite é de 3 currículos por conta. Por favor, apague algum para criar um novo.');
              return;
            }
            onEditResume()
          }}
          className="flex-1 sm:flex-none justify-center flex items-center gap-2 bg-neutral-900 text-white rounded-lg px-6 py-3 text-sm font-semibold hover:bg-neutral-800 transition shadow-sm"
        >
          <Plus className="w-5 h-5" />
          Criar Currículo em Branco
        </button>
        <button 
          onClick={() => {
            if (resumes.length >= 3) {
              alert('O limite é de 3 currículos por conta. Por favor, apague algum para criar um novo.');
              return;
            }
            setShowImportDialog(true)
          }}
          className="flex-1 sm:flex-none justify-center flex items-center gap-2 bg-white text-neutral-800 border-2 border-neutral-200 rounded-lg px-6 py-3 text-sm font-semibold hover:bg-neutral-50 transition shadow-sm"
        >
          <Upload className="w-5 h-5" />
          Importar Currículo Antigo
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-24 text-neutral-400 font-medium text-lg tracking-wide">Carregando currículos...</div>
      ) : resumes.length === 0 ? (
        <div className="text-center py-32 border border-dashed border-neutral-300 rounded-[32px] bg-[#fcfcfc]">
          <FileDown className="w-12 h-12 text-neutral-300 mx-auto mb-6" />
          <h3 className="text-2xl font-bold text-neutral-900 mb-3 tracking-tight">Nenhum currículo ainda</h3>
          <p className="text-neutral-500 max-w-sm mx-auto text-base">Crie seu primeiro currículo manualmente ou importe os dados de um arquivo antigo rapidamente.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resumes.map(resume => (
            <div 
              key={resume.id} 
              onClick={() => onEditResume(resume.id)}
              className="bg-white rounded-[24px] shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-neutral-100 p-6 flex flex-col cursor-pointer hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:border-neutral-200 hover:-translate-y-1 transition-all duration-300 group relative"
            >
              <div className="flex justify-between items-start mb-5">
                <div className="flex-1 pr-4">
                  <h3 className="font-bold text-neutral-900 text-xl truncate mb-1.5 tracking-tight">{resume.title || 'Sem título'}</h3>
                  <p className="text-[11px] font-semibold text-neutral-400 uppercase tracking-widest mt-1">Atualizado {new Date(resume.updatedAt).toLocaleDateString()}</p>
                </div>
                <button 
                  onClick={(e) => handleDelete(e, resume.id!)}
                  className="p-2 text-neutral-300 hover:text-red-500 hover:bg-red-50 rounded-full opacity-0 group-hover:opacity-100 transition-all focus:opacity-100"
                  title="Deletar"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1">
                <p className="text-sm text-neutral-500 line-clamp-3 leading-relaxed font-medium">
                  {resume.summary || 'Nenhum resumo adicionado.'}
                </p>
              </div>
              <div className="flex items-center justify-between mt-8 pt-4 border-t border-neutral-100">
                  <span className="flex items-center gap-2 text-sm font-bold text-[#111] group-hover:text-blue-600 transition">
                   <Edit className="w-4 h-4" /> Editar Currículo
                 </span>
                 <button 
                   onClick={(e) => {
                      e.stopPropagation();
                      setShowRemakeDialog(resume);
                   }}
                   className="flex items-center gap-1.5 text-[13px] font-bold text-purple-700 hover:text-purple-800 bg-purple-50 px-3 py-1.5 rounded-lg hover:bg-purple-100 transition shadow-sm border border-purple-100"
                   title="Deixe a IA criar uma variação aprimorada deste currículo"
                 >
                   <Sparkles className="w-3 h-3" /> Derivar com IA
                 </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Import Modal */}
      {showImportDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-[24px] shadow-[0_20px_40px_rgba(0,0,0,0.1)] w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in slide-in-from-bottom-4 duration-300">
            <div className="p-8 border-b border-neutral-100">
              <h2 className="text-2xl font-bold tracking-tight text-neutral-900 mb-2">Importar Currículo</h2>
              <p className="text-neutral-500 leading-relaxed text-sm">Faça o upload de currículos em formato PDF ou imagens. Nós usamos Inteligência Artificial para extrair os dados e organizá-los da melhor forma.</p>
            </div>
            <div className="p-8 overflow-y-auto bg-[#fcfcfc]">
              <label className="flex flex-col items-center justify-center w-full h-56 border-2 border-neutral-200 border-dashed rounded-[20px] cursor-pointer bg-white hover:bg-neutral-50 transition-colors shadow-sm">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-10 h-10 text-neutral-400 mb-4" />
                  <p className="mb-2 text-sm text-neutral-600"><span className="font-bold text-neutral-900">Clique para selecionar</span> ou arraste</p>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-400">PDF ou Imagens</p>
                </div>
                <input 
                  type="file" 
                  multiple 
                  accept="application/pdf,image/*"
                  className="hidden" 
                  onChange={e => setImportingFiles(Array.from(e.target.files || []))}
                />
              </label>
              
              {importingFiles.length > 0 && (
                <div className="mt-6 flex flex-col gap-2">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Arquivos Selecionados</h4>
                  {importingFiles.map((file, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-neutral-900 bg-white shadow-sm px-4 py-3 rounded-xl border border-neutral-200">
                      <span className="truncate font-medium">{file.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-6 border-t border-neutral-100 bg-white flex justify-end gap-3 rounded-b-[24px]">
              <button 
                onClick={() => {
                  setShowImportDialog(false)
                  setImportingFiles([])
                }}
                className="px-6 py-3 text-sm font-bold text-neutral-700 bg-white hover:bg-neutral-50 rounded-xl disabled:opacity-50 transition"
                disabled={isImporting}
              >
                Cancelar
              </button>
              <button 
                onClick={handleImport}
                className="px-6 py-3 text-sm font-bold text-white bg-[#111] rounded-xl hover:bg-black disabled:opacity-50 transition flex items-center gap-2 shadow-md"
                disabled={isImporting || importingFiles.length === 0}
              >
                {isImporting ? 'Lendo Arquivo...' : 'Importar com IA'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remake AI Modal */}
      {showRemakeDialog && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-[24px] shadow-[0_20px_40px_rgba(0,0,0,0.1)] w-full max-w-lg overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 duration-300">
            <div className="p-8 border-b border-neutral-100 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-purple-100 to-transparent opacity-50 pointer-events-none rounded-tr-[24px]"></div>
              <h2 className="text-xl font-bold tracking-tight text-neutral-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                Criar Variação IA
              </h2>
              <p className="text-sm text-neutral-500 mt-2 leading-relaxed">Como devemos reescrever o currículo "{showRemakeDialog.title}"? Uma NOVA cópia será gerada sem afetar a original.</p>
            </div>
            <div className="p-8 bg-[#fcfcfc]">
              <textarea
                value={aiPrompt}
                onChange={e => setAiPrompt(e.target.value)}
                placeholder="Ex: Adapte este currículo para o cargo de Engenheiro de Software Sênior em banco internacional, destaque minhas lideranças técnicas e reescreva o resumo em inglês."
                className="w-full h-36 p-4 text-sm border border-neutral-200 rounded-[16px] focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 bg-white transition resize-none shadow-sm leading-relaxed text-neutral-900 placeholder:text-neutral-400"
              />
            </div>
            <div className="p-6 border-t border-neutral-100 bg-white flex justify-end gap-3 rounded-b-[24px]">
              <button 
                onClick={() => {
                  setShowRemakeDialog(null);
                  setAiPrompt("");
                }}
                className="px-6 py-3 text-sm font-bold text-neutral-700 bg-white hover:bg-neutral-50 rounded-xl disabled:opacity-50 transition"
                disabled={isProcessingAI}
              >
                Cancelar
              </button>
              <button 
                onClick={handleDuplicateWithAI}
                className="px-6 py-3 text-sm font-bold text-white bg-purple-600 rounded-xl hover:bg-purple-700 disabled:opacity-50 transition flex items-center gap-2 shadow-md"
                disabled={isProcessingAI || !aiPrompt.trim()}
              >
                {isProcessingAI ? 'Gerando Cópia...' : 'Gerar Nova Variação'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};
