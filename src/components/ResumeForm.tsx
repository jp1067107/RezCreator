import React, { useState } from 'react';
import { ResumeData, Experience, Education } from '../types';
import { improveTextWithAI, generateCoverLetter } from '../services/aiService';
import { Sparkles, Plus, Trash2, FileText } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useAuth } from '../context/AuthContext';

export const ResumeForm: React.FC<{
  resume: ResumeData;
  onChange: (updates: Partial<ResumeData>) => void;
}> = ({ resume, onChange }) => {
  const [activeTab, setActiveTab] = useState<'resume' | 'coverLetter'>('resume');
  const [clTone, setClTone] = useState('Profissional');
  const [clCompany, setClCompany] = useState('');
  const [clJobTitle, setClJobTitle] = useState('');
  const [generatingCL, setGeneratingCL] = useState(false);
  const { userProfile } = useAuth();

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
    <div className="p-6 md:p-10 max-w-2xl mx-auto space-y-12 pb-32 font-sans text-neutral-900">
      
      {/* Tabs */}
      <div className="flex bg-neutral-100 p-1.5 rounded-xl border border-neutral-200/60 shadow-sm">
         <button 
           className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-[8px] text-sm transition-all ${activeTab === 'resume' ? 'bg-white shadow border border-neutral-200/50 text-neutral-900 font-bold' : 'text-neutral-500 font-medium hover:text-neutral-900'}`}
           onClick={() => setActiveTab('resume')}
         >
           Currículo
         </button>
         <button 
           className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-[8px] text-sm transition-all ${activeTab === 'coverLetter' ? 'bg-white shadow border border-neutral-200/50 text-neutral-900 font-bold' : 'text-neutral-500 font-medium hover:text-neutral-900'}`}
           onClick={() => setActiveTab('coverLetter')}
         >
           Carta de Apresentação
         </button>
      </div>

      {activeTab === 'coverLetter' ? (
        <section className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
           <div className="bg-white p-8 border border-neutral-200 rounded-[24px] shadow-[0_4px_24px_rgba(0,0,0,0.02)] space-y-6 relative overflow-hidden">
             
             {/* Small accent corner */}
             <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-amber-100 to-transparent opacity-50 pointer-events-none rounded-tr-[24px]"></div>

             <h3 className="text-xl font-bold text-neutral-900 flex items-center gap-2 tracking-tight">
               <Sparkles className="w-5 h-5 text-amber-500" />
               Gerador IA
             </h3>
             <div className="grid grid-cols-2 gap-5">
               <div>
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-neutral-500 mb-2">Empresa Alvo</label>
                  <input type="text" className="w-full border-neutral-200 rounded-xl text-sm focus:ring-neutral-900 focus:border-neutral-900 bg-neutral-50 px-4 py-3" value={clCompany} onChange={e => setClCompany(e.target.value)} placeholder="Ex: Google" />
               </div>
               <div>
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-neutral-500 mb-2">Cargo Alvo</label>
                  <input type="text" className="w-full border-neutral-200 rounded-xl text-sm focus:ring-neutral-900 focus:border-neutral-900 bg-neutral-50 px-4 py-3" value={clJobTitle} onChange={e => setClJobTitle(e.target.value)} placeholder="Ex: Engenheiro de Software Sênior" />
               </div>
               <div className="col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-neutral-500 mb-2">Tom da Carta</label>
                  <select className="w-full border-neutral-200 rounded-xl text-sm focus:ring-neutral-900 focus:border-neutral-900 bg-neutral-50 px-4 py-3" value={clTone} onChange={e => setClTone(e.target.value)}>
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
               className="w-full flex items-center justify-center gap-2 bg-[#111] text-white rounded-xl py-4 font-bold tracking-wide hover:bg-neutral-800 transition shadow-md disabled:opacity-50 mt-4"
             >
               {generatingCL ? 'Gerando Mágicamente...' : 'Gerar Carta Baseada no Currículo'}
             </button>
           </div>
           
           <div>
             <label className="block text-sm font-bold text-neutral-900 mb-3 tracking-tight">Carta Gerada (Edite se quiser)</label>
             <textarea 
               rows={15} 
               className="w-full border border-neutral-200 rounded-[20px] shadow-sm p-6 text-sm focus:ring-2 focus:ring-neutral-900 focus:border-transparent outline-none resize-none bg-white leading-relaxed text-neutral-700"
               value={resume.coverLetter || ''}
               onChange={e => onChange({ coverLetter: e.target.value })}
               placeholder="A sua carta de apresentação aparecerá aqui..."
             />
           </div>
        </section>
      ) : (
      <div className="space-y-12 animate-in fade-in duration-300">
      
      {/* Template Selection */}
      <section>
        <h3 className="text-xl font-bold text-neutral-900 mb-5 tracking-tight border-b border-neutral-100 pb-3">Aparência do Currículo</h3>
        <div className="flex gap-4">
          {['executivo', 'tecnico', 'criativo'].map(tmpl => (
            <label key={tmpl} className={`flex-1 py-4 px-2 border-2 rounded-[16px] cursor-pointer text-center capitalize text-sm font-bold transition-all ${resume.templateType === tmpl ? 'border-[#111] bg-[#111] text-white shadow-md scale-105' : 'border-neutral-200 text-neutral-600 bg-white hover:bg-neutral-50 hover:border-neutral-300'}`}>
              <input type="radio" name="template" className="sr-only" checked={resume.templateType === tmpl} onChange={() => onChange({ templateType: tmpl as any })} />
              {tmpl}
            </label>
          ))}
        </div>
      </section>

      {/* Personal Info */}
      <section className="bg-white p-6 rounded-[20px] shadow-[0_2px_12px_rgba(0,0,0,0.02)] border border-neutral-100">
        <h3 className="text-xl font-bold text-neutral-900 mb-6 tracking-tight">Dados Pessoais</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-500 mb-1.5">Nome Completo</label>
            <input type="text" className="w-full border-neutral-200 rounded-lg text-sm bg-neutral-50 px-3 py-2.5 focus:bg-white focus:ring-neutral-900 focus:border-neutral-900 transition" value={resume.personalInfo?.fullName || ''} onChange={e => updatePersonalInfo('fullName', e.target.value)} />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-500 mb-1.5">Cargo Alvo</label>
            <input type="text" className="w-full border-neutral-200 rounded-lg text-sm bg-neutral-50 px-3 py-2.5 focus:bg-white focus:ring-neutral-900 focus:border-neutral-900 transition" value={resume.personalInfo?.jobTitle || ''} onChange={e => updatePersonalInfo('jobTitle', e.target.value)} />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-500 mb-1.5">E-mail</label>
            <input type="email" className="w-full border-neutral-200 rounded-lg text-sm bg-neutral-50 px-3 py-2.5 focus:bg-white focus:ring-neutral-900 focus:border-neutral-900 transition" value={resume.personalInfo?.email || ''} onChange={e => updatePersonalInfo('email', e.target.value)} />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-500 mb-1.5">Telefone</label>
            <input type="text" className="w-full border-neutral-200 rounded-lg text-sm bg-neutral-50 px-3 py-2.5 focus:bg-white focus:ring-neutral-900 focus:border-neutral-900 transition" value={resume.personalInfo?.phone || ''} onChange={e => updatePersonalInfo('phone', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
             <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-500 mb-1.5">Localização (Cidade, Estado)</label>
             <input type="text" className="w-full border-neutral-200 rounded-lg text-sm bg-neutral-50 px-3 py-2.5 focus:bg-white focus:ring-neutral-900 focus:border-neutral-900 transition" value={resume.personalInfo?.location || ''} onChange={e => updatePersonalInfo('location', e.target.value)} />
          </div>
        </div>
      </section>

      {/* Summary */}
      <section>
        <div className="flex justify-between items-center mb-4 border-b border-neutral-100 pb-3">
          <h3 className="text-xl font-bold text-neutral-900 tracking-tight">Resumo Profissional</h3>
          <button 
            onClick={() => handleAIImprovement(resume.summary, 'resumo profissional', (t) => onChange({ summary: t }))}
            className="text-[11px] flex items-center gap-1 text-amber-600 bg-amber-50 px-3 py-1.5 rounded hover:bg-amber-100 font-bold uppercase tracking-widest transition"
          >
            <Sparkles className="w-3.5 h-3.5" /> Auto Melhorar
          </button>
        </div>
        <textarea 
          rows={5} 
          className="w-full border-neutral-200 rounded-[16px] bg-white p-5 text-sm focus:ring-2 focus:ring-neutral-900 focus:border-transparent outline-none resize-none shadow-sm leading-relaxed"
          value={resume.summary || ''}
          onChange={e => onChange({ summary: e.target.value })}
          placeholder="Um breve resumo sobre a carreira..."
        />
      </section>

      {/* Experiences */}
      <section>
        <div className="flex justify-between items-center mb-4 border-b border-neutral-100 pb-3">
          <h3 className="text-xl font-bold text-neutral-900 tracking-tight">Experiência</h3>
          <button onClick={() => onChange({ experiences: [...(resume.experiences || []), { id: uuidv4(), company: '', position: '', startDate: '', endDate: '', current: false, description: '' }] })} className="text-[11px] font-bold uppercase tracking-widest text-[#111] bg-neutral-100 hover:bg-neutral-200 px-3 py-1.5 flex items-center gap-1.5 rounded-md transition shadow-sm">
            <Plus className="w-3.5 h-3.5"/> Adicionar
          </button>
        </div>
        <div className="space-y-6">
          {(resume.experiences || []).map((exp, index) => (
            <div key={exp.id} className="p-6 border border-neutral-200 rounded-[20px] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.02)] relative group">
              <button 
                onClick={() => onChange({ experiences: resume.experiences.filter(e => e.id !== exp.id) })}
                className="absolute top-5 right-5 text-neutral-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-md transition opacity-0 group-hover:opacity-100 focus:opacity-100"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              
              <div className="grid grid-cols-2 gap-5 mb-5 md:pr-10">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-1.5">Empresa</label>
                  <input type="text" className="w-full border-none shadow-[inset_0_0_0_1px_#e5e5e5] focus:shadow-[inset_0_0_0_2px_#111] rounded-lg text-sm bg-neutral-50 px-3 py-2.5 transition" value={exp.company} onChange={e => {
                    const newExps = [...resume.experiences];
                    newExps[index].company = e.target.value;
                    onChange({ experiences: newExps });
                  }} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-1.5">Cargo</label>
                  <input type="text" className="w-full border-none shadow-[inset_0_0_0_1px_#e5e5e5] focus:shadow-[inset_0_0_0_2px_#111] rounded-lg text-sm bg-neutral-50 px-3 py-2.5 transition" value={exp.position} onChange={e => {
                    const newExps = [...resume.experiences];
                    newExps[index].position = e.target.value;
                    onChange({ experiences: newExps });
                  }} />
                </div>
              </div>

              <div>
                 <div className="flex justify-between items-center mb-2">
                   <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-400">Descrição das Atividades</label>
                   <button 
                    onClick={() => handleAIImprovement(exp.description, 'experiência profissional na empresa ' + exp.company, (t) => {
                      const newExps = [...resume.experiences];
                      newExps[index].description = t;
                      onChange({ experiences: newExps });
                    })}
                    className="text-[10px] flex items-center gap-1 text-amber-600 bg-amber-50 px-2 py-1 rounded hover:bg-amber-100 font-bold uppercase tracking-widest transition"
                  >
                    <Sparkles className="w-3 h-3" /> IA Melhorar
                  </button>
                 </div>
                 <textarea rows={4} className="w-full border border-neutral-200 rounded-xl bg-neutral-50 p-4 text-sm focus:ring-2 focus:ring-neutral-900 focus:bg-white border-transparent outline-none resize-y leading-relaxed transition" value={exp.description} onChange={e => {
                    const newExps = [...resume.experiences];
                    newExps[index].description = e.target.value;
                    onChange({ experiences: newExps });
                  }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Education */}
      <section>
        <div className="flex justify-between items-center mb-4 border-b border-neutral-100 pb-3">
          <h3 className="text-xl font-bold text-neutral-900 tracking-tight">Formação Acadêmica</h3>
          <button onClick={() => onChange({ education: [...(resume.education || []), { id: uuidv4(), institution: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '', current: false }] })} className="text-[11px] font-bold uppercase tracking-widest text-[#111] bg-neutral-100 hover:bg-neutral-200 px-3 py-1.5 flex items-center gap-1.5 rounded-md transition shadow-sm">
            <Plus className="w-3.5 h-3.5"/> Adicionar
          </button>
        </div>
        <div className="space-y-4">
           {(resume.education || []).map((edu, index) => (
             <div key={edu.id} className="p-6 border border-neutral-200 rounded-[20px] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.02)] grid grid-cols-2 gap-5 relative group">
                 <button onClick={() => onChange({ education: resume.education.filter(e => e.id !== edu.id) })} className="absolute top-5 right-5 text-neutral-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-md transition opacity-0 group-hover:opacity-100 focus:opacity-100"><Trash2 className="w-4 h-4" /></button>
                 <div className="col-span-2 sm:col-span-1 md:pr-6">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-1.5">Instituição</label>
                  <input type="text" className="w-full border-none shadow-[inset_0_0_0_1px_#e5e5e5] focus:shadow-[inset_0_0_0_2px_#111] rounded-lg text-sm bg-neutral-50 px-3 py-2.5 transition" value={edu.institution} onChange={e => { const arr = [...resume.education]; arr[index].institution = e.target.value; onChange({ education: arr }); }} />
                 </div>
                 <div className="col-span-2 sm:col-span-1 md:pr-6">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-1.5">Curso / Grau</label>
                  <input type="text" className="w-full border-none shadow-[inset_0_0_0_1px_#e5e5e5] focus:shadow-[inset_0_0_0_2px_#111] rounded-lg text-sm bg-neutral-50 px-3 py-2.5 transition" value={edu.degree} onChange={e => { const arr = [...resume.education]; arr[index].degree = e.target.value; onChange({ education: arr }); }} />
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
