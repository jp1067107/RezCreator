import React from 'react';
import { ResumeData } from '../types';

// Helper to highlight ATS keywords
const highlightText = (text: string, keywords: string[] = [], templateType: string) => {
  if (!text || keywords.length === 0) return text;
  
  // Sort keywords by length descending to match longer phrases first
  const sortedKeywords = [...keywords].sort((a, b) => b.length - a.length);
  
  // Create a regex that is case insensitive
  const regex = new RegExp(`(${sortedKeywords.map(k => k.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')).join('|')})`, 'gi');
  
  const getHighlightClass = (t: string) => {
     if (t === 'tecnico') return 'font-mono text-[10px] bg-blue-100 text-blue-800 px-1 py-0.5 rounded-sm mx-0.5';
     if (t === 'criativo') return 'font-bold text-amber-600';
     return 'font-semibold text-neutral-900 border-b border-neutral-300';
  };

  const parts = text.split(regex);
  return parts.map((part, i) => {
    if (sortedKeywords.some(k => k.toLowerCase() === part.toLowerCase())) {
      return <span key={i} className={getHighlightClass(templateType)}>{part}</span>;
    }
    return part;
  });
};

export const ResumePreview: React.FC<{ resume: ResumeData }> = ({ resume }) => {
  // Default to executivo for missing cases
  const t = resume.templateType || 'executivo';
  
  // Base classes that change per template
  const containerClass = t === 'criativo' ? 'font-sans' : t === 'tecnico' ? 'font-mono text-sm' : 'font-serif';
  const headerClass = t === 'criativo' 
      ? 'bg-neutral-900 text-white p-8 -mx-[12mm] -mt-[12mm] mb-8' 
      : t === 'tecnico' 
      ? 'border-b-2 border-blue-600 pb-4 mb-6 relative'
      : 'text-center border-b-[1.5px] border-neutral-800 pb-6 mb-8';
      
  const nameClass = t === 'criativo'
      ? 'text-4xl font-extrabold tracking-tight mb-2'
      : t === 'tecnico'
      ? 'text-3xl font-bold tracking-tight text-neutral-900'
      : 'text-4xl font-medium tracking-wide uppercase text-neutral-900 mb-2';

  const titleClass = t === 'criativo'
      ? 'text-lg text-neutral-400 font-medium'
      : t === 'tecnico'
      ? 'text-blue-600 font-semibold text-sm mt-1 uppercase'
      : 'text-sm tracking-[0.2em] uppercase text-neutral-500';

  const sectionLabelClass = t === 'criativo'
      ? 'text-sm font-bold text-neutral-900 uppercase tracking-wider mb-4 flex items-center gap-4 after:content-[""] after:h-px after:flex-1 after:bg-neutral-200'
      : t === 'tecnico'
      ? 'text-xs font-bold text-blue-600 uppercase tracking-widest mb-4 bg-blue-50 py-1 px-2 border-l-2 border-blue-600'
      : 'text-xs font-bold uppercase tracking-[0.15em] text-neutral-800 mb-6 border-b border-neutral-200 pb-2';

  return (
    <div 
      className="bg-white shadow-[0_12px_40px_rgba(0,0,0,0.08)] border border-neutral-200 w-[210mm] min-h-[297mm] shrink-0 transform-gpu overflow-hidden" 
      id="pdf-preview-container"
    >
      <div className={`h-full w-full p-[12mm] text-[10pt] leading-[1.6] text-neutral-800 ${containerClass}`}>
        
        {/* Header */}
        <header className={headerClass}>
          {t === 'tecnico' && <div className="absolute top-0 right-0 text-[10px] text-neutral-400">// RESUME.DAT</div>}
          <h1 className={nameClass}>
            {resume.personalInfo?.fullName || 'Nome Completo'}
          </h1>
          <p className={titleClass}>
            {resume.personalInfo?.jobTitle || 'Cargo Pretendido'}
          </p>
          <div className={`flex flex-wrap gap-x-4 gap-y-1 mt-4 text-[9pt] ${t === 'criativo' ? 'text-neutral-400' : 'text-neutral-500'} ${t === 'executivo' ? 'justify-center font-sans' : ''}`}>
            {resume.personalInfo?.location && <span>{resume.personalInfo.location}</span>}
            {resume.personalInfo?.phone && <span>{resume.personalInfo.phone}</span>}
            {resume.personalInfo?.email && <span>{resume.personalInfo.email}</span>}
          </div>
        </header>

        <div className={t === 'criativo' ? 'grid grid-cols-3 gap-8' : ''}>
          
          <div className={t === 'criativo' ? 'col-span-1 border-r border-neutral-100 pr-8' : ''}>
             {/* Summary - Left column in criativo, Full width otherwise */}
            {resume.summary && (
              <section className={t === 'criativo' ? 'mb-8' : 'mb-8'}>
                <h2 className={sectionLabelClass}>
                  Resumo
                </h2>
                <p className={`text-[9.5pt] ${t === 'executivo' ? 'text-justify font-sans leading-relaxed' : t === 'tecnico' ? 'text-left' : 'leading-relaxed'}`}>
                  {highlightText(resume.summary, resume.keywords, t)}
                </p>
              </section>
            )}

            {/* If criativo, we can put Education here on the left sidebar */}
            {t === 'criativo' && resume.education && resume.education.length > 0 && (
              <section className="mb-8">
                <h2 className={sectionLabelClass}>Formação</h2>
                <div className="space-y-4">
                  {resume.education.map((edu) => (
                    <div key={edu.id}>
                      <h3 className="font-bold text-neutral-900 text-sm leading-tight mb-1">{edu.degree}</h3>
                      <div className="text-[9pt] text-neutral-500 mb-1">{edu.institution}</div>
                      <div className="text-[8pt] text-neutral-400 bg-neutral-100 inline-block px-1.5 py-0.5 rounded">{edu.startDate} - {edu.endDate}</div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className={t === 'criativo' ? 'col-span-2' : ''}>
            {/* Experience */}
            {resume.experiences && resume.experiences.length > 0 && (
              <section className="mb-8">
                <h2 className={sectionLabelClass}>
                   Experiência
                </h2>
                <div className="space-y-6">
                  {resume.experiences.map((exp) => (
                    <div key={exp.id} className={t === 'tecnico' ? 'relative pl-4 border-l border-neutral-200' : ''}>
                      {t === 'tecnico' && <div className="absolute top-1.5 -left-[3px] w-1.5 h-1.5 bg-blue-600 rounded-full" />}
                      
                      <div className="flex justify-between items-baseline mb-1">
                        <h3 className={`font-bold ${t === 'executivo' ? 'text-neutral-900 font-serif text-[11pt]' : 'text-neutral-900'}`}>{exp.position}</h3>
                        {t !== 'criativo' && <span className={`text-[8.5pt] ${t === 'tecnico' ? 'text-neutral-500' : 'text-neutral-500 uppercase tracking-wider font-sans font-medium'}`}>{exp.startDate} {exp.endDate && `- ${exp.endDate}`}</span>}
                      </div>
                      
                      <div className={`mb-3 ${t === 'executivo' ? 'text-[10pt] font-sans font-medium text-neutral-800' : t === 'tecnico' ? 'text-[9.5pt] text-blue-700' : 'text-[9.5pt] font-semibold text-neutral-700'}`}>
                         <span>{exp.company}</span>
                         {t === 'criativo' && <span className="ml-2 font-normal text-[8pt] text-neutral-400 bg-neutral-100 px-2 py-0.5 rounded-full">{exp.startDate} {exp.endDate && `- ${exp.endDate}`}</span>}
                      </div>

                      {exp.description && (
                        <p className={`text-[9.5pt] ${t === 'executivo' ? 'text-justify font-sans leading-relaxed text-neutral-600' : t === 'tecnico' ? 'text-neutral-600' : 'text-neutral-600 leading-relaxed'} whitespace-pre-line`}>
                          {highlightText(exp.description, resume.keywords, t)}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Education (if not criativo) */}
            {t !== 'criativo' && resume.education && resume.education.length > 0 && (
              <section className="mb-6">
                <h2 className={sectionLabelClass}>
                  Formação
                </h2>
                <div className="space-y-4">
                  {resume.education.map((edu) => (
                    <div key={edu.id} className="flex justify-between items-end">
                      <div>
                        <h3 className={`font-bold ${t === 'executivo' ? 'font-serif text-[11pt]' : ''}`}>{edu.degree}</h3>
                        <div className={`text-[9.5pt] ${t === 'executivo' ? 'font-sans text-neutral-600' : 'text-neutral-600'}`}>
                           {edu.institution}
                        </div>
                      </div>
                       <div className={`text-[8.5pt] ${t === 'executivo' ? 'font-sans text-neutral-500 uppercase tracking-wider' : 'text-neutral-500'}`}>
                          {edu.startDate} - {edu.endDate}
                       </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
          
        </div>

      </div>
    </div>
  );
};
