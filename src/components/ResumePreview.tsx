import React from 'react';
import { ResumeData } from '../types';

// Helper to highlight ATS keywords
const highlightText = (text: string, keywords: string[] = []) => {
  if (!text || keywords.length === 0) return text;
  
  // Sort keywords by length descending to match longer phrases first
  const sortedKeywords = [...keywords].sort((a, b) => b.length - a.length);
  
  // Create a regex that is case insensitive
  const regex = new RegExp(`(${sortedKeywords.map(k => k.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')).join('|')})`, 'gi');
  
  const parts = text.split(regex);
  return parts.map((part, i) => {
    if (sortedKeywords.some(k => k.toLowerCase() === part.toLowerCase())) {
      return <span key={i} className="font-bold text-indigo-700 bg-indigo-50/50 px-0.5 rounded">{part}</span>;
    }
    return part;
  });
};

export const ResumePreview: React.FC<{ resume: ResumeData }> = ({ resume }) => {
  const t = resume.templateType || 'modern';
  
  return (
    <div 
      className="bg-white shadow-xl shadow-gray-200/50 border border-gray-200 aspect-[1/1.414] w-[210mm] max-w-full shrink-0 origin-top transform-gpu overflow-hidden" 
      id="pdf-preview-container"
      style={{
         // Ensure standard A4 ratio regardless of screen size while editing
      }}
    >
      <div className={`h-full w-full p-[12mm] text-[10pt] leading-[1.5] ${t === 'modern' ? 'font-sans' : t === 'classic' ? 'font-serif' : 'font-sans'}`}>
        
        {/* Header */}
        <header className={`mb-6 ${t === 'modern' ? 'border-b-2 border-indigo-600 pb-4' : t === 'classic' ? 'text-center border-b border-gray-400 pb-4' : 'text-center'}`}>
          <h1 className={`text-3xl font-bold text-gray-900 ${t === 'classic' && 'uppercase tracking-widest'}`}>
            {resume.personalInfo?.fullName || 'Nome Completo'}
          </h1>
          <p className="text-sm font-medium text-gray-600 mt-1 uppercase tracking-wide">
            {resume.personalInfo?.jobTitle || 'Cargo Pretendido'}
          </p>
          <div className={`flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-gray-500 ${t === 'classic' || t === 'minimalist' ? 'justify-center' : ''}`}>
            {resume.personalInfo?.location && <span>{resume.personalInfo.location}</span>}
            {resume.personalInfo?.phone && <span>{resume.personalInfo.phone}</span>}
            {resume.personalInfo?.email && <span>{resume.personalInfo.email}</span>}
          </div>
        </header>

        {/* Summary */}
        {resume.summary && (
          <section className="mb-6 mb-6">
            <h2 className="text-[11pt] font-semibold text-gray-900 mb-2 uppercase tracking-wider">
              {t === 'modern' && <span className="text-indigo-600 mr-2">■</span>}
              Resumo
            </h2>
            <p className="text-gray-700 text-[10pt] text-justify">
              {highlightText(resume.summary, resume.keywords)}
            </p>
          </section>
        )}

        {/* Experience */}
        {resume.experiences && resume.experiences.length > 0 && (
          <section className="mb-6">
            <h2 className="text-[11pt] font-semibold text-gray-900 mb-3 uppercase tracking-wider">
              {t === 'modern' && <span className="text-indigo-600 mr-2">■</span>}
              Experiência Profissional
            </h2>
            <div className="space-y-4">
              {resume.experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline mb-1">
                    <h3 className="font-bold text-gray-900">{exp.position}</h3>
                  </div>
                  <div className="flex justify-between items-baseline mb-2 text-xs font-medium text-gray-600">
                     <span>{exp.company}</span>
                     <span>{exp.startDate} {exp.endDate && `- ${exp.endDate}`}</span>
                  </div>
                  {exp.description && (
                    <p className="text-gray-700 text-[9.5pt] whitespace-pre-line text-justify pl-3 border-l-2 border-gray-100">
                      {highlightText(exp.description, resume.keywords)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Education */}
        {resume.education && resume.education.length > 0 && (
          <section className="mb-6">
            <h2 className="text-[11pt] font-semibold text-gray-900 mb-3 uppercase tracking-wider">
              {t === 'modern' && <span className="text-indigo-600 mr-2">■</span>}
              Formação Acadêmica
            </h2>
            <div className="space-y-3">
              {resume.education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-bold text-gray-900">{edu.degree}</h3>
                  </div>
                  <div className="text-[9.5pt] text-gray-700">
                     {edu.institution}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

      </div>
    </div>
  );
};
