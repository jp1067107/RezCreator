import React, { useState } from 'react';
import { ResumeData, Experience, Education } from '../types';
import { improveTextWithAI, generateCoverLetter } from '../services/aiService';
import { Sparkles, Plus, Trash2, FileText } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export const ResumeForm: React.FC<{
  resume: ResumeData;
  onChange: (updates: Partial<ResumeData>) => void;
}> = ({ resume, onChange }) => {
  const [activeTab, setActiveTab] = useState<'resume' | 'coverLetter'>('resume');
  const [clTone, setClTone] = useState('Profissional');
  const [clCompany, setClCompany] = useState('');
  const [clJobTitle, setClJobTitle] = useState('');
  const [generatingCL, setGeneratingCL] = useState(false);

  const handleAIImprovement = async (text: string, context: string, callback: (newText: string) => void) => {
    if (!text.trim()) return;
    try {
      const improved = await improveTextWithAI(text, context);
      callback(improved);
    } catch (e) {
      alert("Erro ao usar IA para melhorar texto.");
    }
  };

  const updatePersonalInfo = (field: keyof ResumeData['personalInfo'], value: string) => {
    onChange({ personalInfo: { ...resume.personalInfo, [field]: value } });
  };

  const handleGenerateCoverLetter = async () => {
    if (!clCompany || !clJobTitle) {
      alert('Por favor, informe a empresa e cargo alvo.');
      return;
    }
    setGeneratingCL(true);
    try {
      const result = await generateCoverLetter(resume, clCompany, clJobTitle, clTone);
      onChange({ coverLetter: result });
    } catch (e) {
      alert("Erro ao gerar carta de apresentação com IA.");
    } finally {
      setGeneratingCL(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-8 pb-32">
      
      {/* Tabs */}
      <div className="flex bg-gray-100 p-1 rounded-lg">
         <button 
           className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition ${activeTab === 'resume' ? 'bg-white shadow-sm text-indigo-700' : 'text-gray-600 hover:text-gray-900'}`}
           onClick={() => setActiveTab('resume')}
         >
           Currículo
         </button>
         <button 
           className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition ${activeTab === 'coverLetter' ? 'bg-white shadow-sm text-indigo-700' : 'text-gray-600 hover:text-gray-900'}`}
           onClick={() => setActiveTab('coverLetter')}
         >
           Carta de Apresentação
         </button>
      </div>

      {activeTab === 'coverLetter' ? (
        <section className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
           <div className="bg-white p-5 border border-gray-200 rounded-xl space-y-4">
             <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
               <Sparkles className="w-5 h-5 text-indigo-600" />
               Gerador IA
             </h3>
             <div className="grid grid-cols-2 gap-4">
               <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Empresa Alvo</label>
                  <input type="text" className="w-full border-gray-300 rounded-md text-sm" value={clCompany} onChange={e => setClCompany(e.target.value)} placeholder="Ex: Google" />
               </div>
               <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Cargo Alvo</label>
                  <input type="text" className="w-full border-gray-300 rounded-md text-sm" value={clJobTitle} onChange={e => setClJobTitle(e.target.value)} placeholder="Ex: Engenheiro de Software Sênior" />
               </div>
               <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Tom da Carta</label>
                  <select className="w-full border-gray-300 rounded-md text-sm" value={clTone} onChange={e => setClTone(e.target.value)}>
                    <option value="Profissional">Profissional e Polido</option>
                    <option value="Agressivo">Agressivo e Voltado a Resultados</option>
                    <option value="Curto">Curto e Direto ao Ponto</option>
                    <option value="Criativo">Criativo e Descontraído</option>
                  </select>
               </div>
             </div>
             <button 
               onClick={handleGenerateCoverLetter}
               disabled={generatingCL}
               className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white rounded-md py-2 font-medium hover:bg-indigo-700 transition disabled:opacity-50"
             >
               {generatingCL ? 'Gerando Mágicamente...' : 'Gerar Carta Baseada no Currículo'}
             </button>
           </div>
           
           <div>
             <label className="block text-sm font-semibold text-gray-900 mb-2">Carta Gerada (Edite se quiser)</label>
             <textarea 
               rows={15} 
               className="w-full border-gray-300 rounded-md shadow-sm p-4 text-sm"
               value={resume.coverLetter || ''}
               onChange={e => onChange({ coverLetter: e.target.value })}
               placeholder="A sua carta de apresentação aparecerá aqui..."
             />
           </div>
        </section>
      ) : (
      <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Template Selection */}
      <section>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Aparência</h3>
        <div className="flex gap-4">
          {['modern', 'classic', 'minimalist'].map(tmpl => (
            <label key={tmpl} className={`flex-1 p-3 border rounded-lg cursor-pointer text-center capitalize text-sm font-medium transition ${resume.templateType === tmpl ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              <input type="radio" name="template" className="sr-only" checked={resume.templateType === tmpl} onChange={() => onChange({ templateType: tmpl as any })} />
              {tmpl}
            </label>
          ))}
        </div>
      </section>

      {/* Personal Info */}
      <section>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Dados Pessoais</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Nome Completo</label>
            <input type="text" className="w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" value={resume.personalInfo?.fullName || ''} onChange={e => updatePersonalInfo('fullName', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Cargo Alvo</label>
            <input type="text" className="w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" value={resume.personalInfo?.jobTitle || ''} onChange={e => updatePersonalInfo('jobTitle', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">E-mail</label>
            <input type="email" className="w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" value={resume.personalInfo?.email || ''} onChange={e => updatePersonalInfo('email', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Telefone</label>
            <input type="text" className="w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" value={resume.personalInfo?.phone || ''} onChange={e => updatePersonalInfo('phone', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
             <label className="block text-xs font-medium text-gray-700 mb-1">Localização (Cidade, Estado)</label>
             <input type="text" className="w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" value={resume.personalInfo?.location || ''} onChange={e => updatePersonalInfo('location', e.target.value)} />
          </div>
        </div>
      </section>

      {/* Summary */}
      <section>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Resumo Profissional</h3>
          <button 
            onClick={() => handleAIImprovement(resume.summary, 'resumo profissional', (t) => onChange({ summary: t }))}
            className="text-xs flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium"
          >
            <Sparkles className="w-3 h-3" /> Melhorar com IA
          </button>
        </div>
        <textarea 
          rows={4} 
          className="w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          value={resume.summary || ''}
          onChange={e => onChange({ summary: e.target.value })}
          placeholder="Um breve resumo sobre a carreira..."
        />
      </section>

      {/* Experiences */}
      <section>
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex justify-between items-center">
          Experiência Profissional
          <button onClick={() => onChange({ experiences: [...(resume.experiences || []), { id: uuidv4(), company: '', position: '', startDate: '', endDate: '', current: false, description: '' }] })} className="text-xs bg-gray-100 px-2 py-1 flex items-center gap-1 rounded hover:bg-gray-200">
            <Plus className="w-3 h-3"/> Adicionar
          </button>
        </h3>
        <div className="space-y-6">
          {(resume.experiences || []).map((exp, index) => (
            <div key={exp.id} className="p-4 border rounded-lg bg-white relative">
              <button 
                onClick={() => onChange({ experiences: resume.experiences.filter(e => e.id !== exp.id) })}
                className="absolute top-4 right-4 text-gray-400 hover:text-red-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Empresa</label>
                  <input type="text" className="w-full border-gray-300 rounded-md shadow-sm text-sm" value={exp.company} onChange={e => {
                    const newExps = [...resume.experiences];
                    newExps[index].company = e.target.value;
                    onChange({ experiences: newExps });
                  }} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Cargo</label>
                  <input type="text" className="w-full border-gray-300 rounded-md shadow-sm text-sm" value={exp.position} onChange={e => {
                    const newExps = [...resume.experiences];
                    newExps[index].position = e.target.value;
                    onChange({ experiences: newExps });
                  }} />
                </div>
              </div>

              <div className="mb-4">
                 <div className="flex justify-between items-center mb-1">
                   <label className="block text-xs font-medium text-gray-700">Descrição das Atividades e Conquistas</label>
                   <button 
                    onClick={() => handleAIImprovement(exp.description, 'experiência profissional na empresa ' + exp.company, (t) => {
                      const newExps = [...resume.experiences];
                      newExps[index].description = t;
                      onChange({ experiences: newExps });
                    })}
                    className="text-xs flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium"
                  >
                    <Sparkles className="w-3 h-3" /> Melhorar com IA
                  </button>
                 </div>
                 <textarea rows={4} className="w-full border-gray-300 rounded-md shadow-sm text-sm" value={exp.description} onChange={e => {
                    const newExps = [...resume.experiences];
                    newExps[index].description = e.target.value;
                    onChange({ experiences: newExps });
                  }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Education (simplified for brevity) */}
      <section>
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex justify-between items-center">
          Formação Acadêmica
          <button onClick={() => onChange({ education: [...(resume.education || []), { id: uuidv4(), institution: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '', current: false }] })} className="text-xs bg-gray-100 px-2 py-1 flex items-center gap-1 rounded hover:bg-gray-200">
            <Plus className="w-3 h-3"/> Adicionar
          </button>
        </h3>
        <div className="space-y-4">
           {(resume.education || []).map((edu, index) => (
             <div key={edu.id} className="p-4 border rounded-lg bg-white grid grid-cols-2 gap-4 relative">
                 <button onClick={() => onChange({ education: resume.education.filter(e => e.id !== edu.id) })} className="absolute top-2 right-2 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                 <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Instituição</label>
                  <input type="text" className="w-full border-gray-300 rounded-md text-sm" value={edu.institution} onChange={e => { const arr = [...resume.education]; arr[index].institution = e.target.value; onChange({ education: arr }); }} />
                 </div>
                 <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Curso / Grau</label>
                  <input type="text" className="w-full border-gray-300 rounded-md text-sm" value={edu.degree} onChange={e => { const arr = [...resume.education]; arr[index].degree = e.target.value; onChange({ education: arr }); }} />
                 </div>
             </div>
           ))}
        </div>
      </section>
      </div>
      )}
    </div>
  );
};
