import React, { useEffect, useState } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, getDocs, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../services/firebaseService';
import { ResumeData } from '../types';
import { Plus, Upload, Trash2, Edit, FileDown } from 'lucide-react';
import { importResumeFromText } from '../services/aiService';

export const Dashboard: React.FC<{
  onEditResume: (resumeId?: string, initialData?: Partial<ResumeData>) => void;
}> = ({ onEditResume }) => {
  const { userProfile } = useAuth();
  const [resumes, setResumes] = useState<ResumeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [importingText, setImportingText] = useState('');
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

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

  const handleImport = async () => {
    if (!importingText.trim()) return;
    setIsImporting(true);
    try {
      const extractedData = await importResumeFromText(importingText);
      setShowImportDialog(false);
      setImportingText('');
      onEditResume(undefined, extractedData);
    } catch (e) {
      alert('Erro ao importar. Verifique o console.');
      console.error(e);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <Layout title="Meus Currículos">
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <button 
          onClick={() => onEditResume()}
          className="flex-1 sm:flex-none justify-center flex items-center gap-2 bg-indigo-600 text-white rounded-lg px-5 py-3 text-sm font-medium hover:bg-indigo-700 transition shadow-sm"
        >
          <Plus className="w-5 h-5" />
          Novo Currículo (Manual)
        </button>
        <button 
          onClick={() => setShowImportDialog(true)}
          className="flex-1 sm:flex-none justify-center flex items-center gap-2 bg-white text-gray-700 border border-gray-300 rounded-lg px-5 py-3 text-sm font-medium hover:bg-gray-50 transition shadow-sm"
        >
          <Upload className="w-5 h-5" />
          Importar de Texto com IA
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20 text-gray-400">Carregando currículos...</div>
      ) : resumes.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-gray-200 rounded-xl">
          <FileDown className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-gray-900">Nenhum currículo ainda</h3>
          <p className="mt-1 text-sm text-gray-500">Crie seu primeiro currículo ou importe de um arquivo antigo.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resumes.map(resume => (
            <div 
              key={resume.id} 
              onClick={() => onEditResume(resume.id)}
              className="bg-white rounded-xl border border-gray-200 p-5 cursor-pointer hover:shadow-md transition group overflow-hidden relative"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-semibold text-gray-900 truncate">{resume.title || 'Sem título'}</h3>
                  <p className="text-xs text-gray-500 mt-1">Atualizado em {new Date(resume.updatedAt).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-2">
                   <button 
                    onClick={(e) => handleDelete(e, resume.id!)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition"
                    title="Deletar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-gray-600 line-clamp-2">
                  {resume.data?.summary || 'Sem resumo gerado.'}
                </p>
                <div className="flex items-center gap-4 text-xs font-medium text-gray-500 mt-4">
                   <span className="flex items-center gap-1"><Edit className="w-3.5 h-3.5" /> Editar</span>
                   {resume.templateType && <span className="inline-block px-2 py-1 bg-gray-100 rounded-md capitalize">{resume.templateType}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Import Modal */}
      {showImportDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">Importar Currículo</h2>
              <p className="text-sm text-gray-500 mt-1">Cole o texto de um currículo antigo ou perfil do LinkedIn e deixe a IA cuidar do resto.</p>
            </div>
            <div className="p-6 overflow-y-auto">
              <textarea 
                className="w-full h-64 border border-gray-300 rounded-lg p-4 text-sm font-sans focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                placeholder="Cole o texto aqui..."
                value={importingText}
                onChange={e => setImportingText(e.target.value)}
              />
            </div>
            <div className="p-6 border-t bg-gray-50 flex justify-end gap-3">
              <button 
                onClick={() => setShowImportDialog(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
                disabled={isImporting}
              >
                Cancelar
              </button>
              <button 
                onClick={handleImport}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 flex items-center gap-2 disabled:opacity-50"
                disabled={isImporting || !importingText.trim()}
              >
                {isImporting ? 'Processando...' : 'Extrair Mágicamente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};
