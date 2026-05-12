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

export const importResumeFromText = async (text: string): Promise<Partial<ResumeData>> => {
  const groq = new Groq({ apiKey: import.meta.env.VITE_GROQ_API_KEY, dangerouslyAllowBrowser: true });
  const prompt = `Extraia os dados deste currículo e retorne ESTRITAMENTE o seguinte formato JSON:
{
  "title": "Nome do Cliente - Cargo",
  "personalInfo": { "fullName": "", "email": "", "phone": "", "location": "", "linkedIn": "", "jobTitle": "" },
  "summary": "",
  "experiences": [ { "id": "uuid-aqui", "company": "", "position": "", "startDate": "", "endDate": "", "current": boolean, "description": "" } ],
  "education": [ { "id": "uuid-aqui", "institution": "", "degree": "", "fieldOfStudy": "", "startDate": "", "endDate": "", "current": boolean, "description": "" } ],
  "skills": [ { "id": "uuid-aqui", "name": "", "level": "Intermediário" } ],
  "courses": [ { "id": "uuid-aqui", "name": "", "institution": "", "completionDate": "" } ]
}
Texto orginal:
${text}`;

  const response = await groq.chat.completions.create({
    messages: [
      { role: "system", content: "Extraia e formate os dados. Responda APENAS com JSON, sem explicações adicionais." },
      { role: "user", content: prompt }
    ],
    model: "llama-3.3-70b-versatile",
    response_format: { type: "json_object" }
  });
  
  try {
    const content = response.choices[0]?.message?.content || "";
    const parsed = JSON.parse(content);
    return parsed;
  } catch (err) {
    console.error("Failed to parse extracted resume", err);
    throw new Error("Não foi possível processar o currículo.");
  }
};
