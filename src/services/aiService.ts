import Groq from 'groq-sdk';
import { ResumeData } from '../types';

export const improveTextWithAI = async (text: string, context: string): Promise<string> => {
  const groq = new Groq({ apiKey: import.meta.env.VITE_GROQ_API_KEY, dangerouslyAllowBrowser: true });
  
  const response = await groq.chat.completions.create({
    messages: [
      {
        role: "system",
        content: `Você é um especialista em carreiras e recrutamento. Melhore o texto a seguir mantendo o mesmo idioma. Ele será usado na seção de ${context} de um currículo.`
      },
      {
        role: "user",
        content: `Melhore este texto e o torne mais focado em resultados, com linguagem corporativa e profissional: "${text}"\nRetorne APENAS o texto melhorado, sem aspas e sem explicações.`
      }
    ],
    model: "llama-3.3-70b-versatile",
  });
  
  return response.choices[0]?.message?.content?.trim() || text;
};

export const extractKeywordsFromResume = async (resumeJson: any): Promise<string[]> => {
  const groq = new Groq({ apiKey: import.meta.env.VITE_GROQ_API_KEY, dangerouslyAllowBrowser: true });
  const prompt = `Analise os dados deste currículo e retorne um array com as 10 palavras-chave (habilidades, tecnologias, processos) mais relevantes para sistemas ATS (Applicant Tracking System). Formato exigido: JSON com a chave "keywords".`;
  
  const response = await groq.chat.completions.create({
    messages: [
      { role: "system", content: "Você é um especialista em ATS. O usuário enviará um JSON. Retorne apenas JSON com o array de strings em 'keywords'." },
      { role: "user", content: `${prompt}\n\n${JSON.stringify(resumeJson)}` }
    ],
    model: "llama-3.3-70b-versatile",
    response_format: { type: "json_object" }
  });
  
  try {
    const content = response.choices[0]?.message?.content || "";
    const parsed = JSON.parse(content);
    return parsed.keywords || [];
  } catch (err) {
    console.error("Failed to parse keywords", err);
    return [];
  }
};

export const generateCoverLetter = async (resumeJson: any, company: string, jobTitle: string, tone: string): Promise<string> => {
  const groq = new Groq({ apiKey: import.meta.env.VITE_GROQ_API_KEY, dangerouslyAllowBrowser: true });
  const prompt = `Escreva uma carta de apresentação para a empresa ${company} e o cargo ${jobTitle}.
O tom da carta deve ser: ${tone}.
Use os dados do currículo abaixo para embasar os argumentos.
Retorne apenas o texto da carta, sem metadados.

Dados do currículo:
${JSON.stringify(resumeJson)}`;

  const response = await groq.chat.completions.create({
    messages: [
      { role: "system", content: "Você é um especialista em recrutamento. Produza apenas a carta de apresentação solicitada." },
      { role: "user", content: prompt }
    ],
    model: "llama-3.3-70b-versatile"
  });
  
  return response.choices[0]?.message?.content?.trim() || "";
};

export const importResumeFromFiles = async (text: string, images: { mimeType: string, data: string }[]): Promise<Partial<ResumeData>> => {
  const response = await fetch('/api/import-resume', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, images })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || "Não foi possível processar o currículo.");
  }

  const parsed = await response.json();
  
  // Transform the new JSON schema into our ResumeData format
  const { v4: uuidv4 } = await import('uuid');
  
  const formattedData: Partial<ResumeData> = {
    title: `Currículo - ${parsed.personalInfo?.fullName || 'Importado'}`,
    personalInfo: parsed.personalInfo,
    summary: parsed.personalInfo?.summary || "",
    experiences: (parsed.experience || []).map((exp: any) => ({
      id: uuidv4(),
      company: exp.company || "",
      position: exp.position || "",
      startDate: exp.startDate || "",
      endDate: exp.endDate || "",
      current: !exp.endDate,
      description: exp.description || ""
    })),
    education: (parsed.education || []).map((edu: any) => ({
      id: uuidv4(),
      institution: edu.institution || "",
      degree: edu.degree || "",
      fieldOfStudy: "",
      startDate: edu.startDate || "",
      endDate: edu.endDate || "",
      current: !edu.endDate,
      description: ""
    })),
    skills: (parsed.skills || []).map((skill: any) => ({
      id: uuidv4(),
      name: skill.name || "",
      level: "Intermediário"
    })),
    courses: (parsed.courses || []).map((course: any) => ({
      id: uuidv4(),
      name: course.name || "",
      institution: course.institution || "",
      completionDate: ""
    })),
  };

  // Add customSections logic if we were storing them (for now they are not explicitly in ResumeData, could merge them into summary or skills?)
  if (parsed.customSections && parsed.customSections.length > 0) {
    let customText = "\n\nSeções Adicionais:\n";
    parsed.customSections.forEach((section: any) => {
      customText += `\n--- ${section.name} ---\n`;
      (section.items || []).forEach((item: any) => {
        customText += `- ${item.title}`;
        if (item.subtitle) customText += ` (${item.subtitle})`;
        if (item.description) customText += `: ${item.description}`;
        customText += "\n";
      });
    });
    formattedData.summary = (formattedData.summary || "") + customText;
  }

  return formattedData;
};

export const editResumeWithAI = async (resumeJson: any, prompt: string): Promise<Partial<ResumeData>> => {
  const response = await fetch('/api/edit-resume', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resumeJson, prompt })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || "Não foi possível modificar o currículo.");
  }

  const parsed = await response.json();
  const { v4: uuidv4 } = await import('uuid');
  
  const formattedData: Partial<ResumeData> = {
    title: `Modificado por IA`,
    personalInfo: parsed.personalInfo,
    summary: parsed.personalInfo?.summary || "",
    experiences: (parsed.experience || []).map((exp: any) => ({
      id: uuidv4(),
      company: exp.company || "",
      position: exp.position || "",
      startDate: exp.startDate || "",
      endDate: exp.endDate || "",
      current: !exp.endDate,
      description: exp.description || ""
    })),
    education: (parsed.education || []).map((edu: any) => ({
      id: uuidv4(),
      institution: edu.institution || "",
      degree: edu.degree || "",
      fieldOfStudy: "",
      startDate: edu.startDate || "",
      endDate: edu.endDate || "",
      current: !edu.endDate,
      description: ""
    })),
    skills: (parsed.skills || []).map((skill: any) => ({
      id: uuidv4(),
      name: skill.name || "",
      level: "Intermediário"
    })),
    courses: (parsed.courses || []).map((course: any) => ({
      id: uuidv4(),
      name: course.name || "",
      institution: course.institution || "",
      completionDate: ""
    })),
  };

  if (parsed.customSections && parsed.customSections.length > 0) {
    let customText = "\n\nSeções Adicionais:\n";
    parsed.customSections.forEach((section: any) => {
      customText += `\n--- ${section.name} ---\n`;
      (section.items || []).forEach((item: any) => {
        customText += `- ${item.title}`;
        if (item.subtitle) customText += ` (${item.subtitle})`;
        if (item.description) customText += `: ${item.description}`;
        customText += "\n";
      });
    });
    formattedData.summary = (formattedData.summary || "") + customText;
  }

  return formattedData;
};
