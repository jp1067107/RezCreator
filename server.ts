import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Initialize Firebase Admin (relies on ADC in Cloud Run or setting GOOGLE_APPLICATION_CREDENTIALS)
try {
  if (getApps().length === 0) {
    initializeApp();
    console.log('Firebase Admin initialized.');
  }
} catch (error) {
  console.error('Failed to initialize Firebase Admin:', error);
}

const db = getFirestore();

const app = express();
const PORT = 3000;

app.use(express.json());

// Cakto Webhook Endpoint
// Cakto generally sends a JSON payload with an event name and transaction/subscription details.
app.post('/api/webhook/cakto', async (req, res) => {
  try {
    const payload = req.body;
    console.log('Received Cakto Webhook:', JSON.stringify(payload, null, 2));

    // Example payload structure (adapt according to official Cakto docs)
    // { event: 'payment.approved', data: { customer: { email: '...' } } }
    
    // As documentation is not fully provided, we will capture the email from common paths:
    const email = payload?.data?.customer?.email || payload?.customer?.email || payload?.email;
    const event = payload?.event || payload?.status;

    if (!email) {
      console.warn('Cakto Webhook: No email found in payload.');
      res.status(400).send('Bad Request: Missing customer email reference');
      return;
    }

    // Typical positive events that mean the user should have an active subscription
    const activeEvents = ['payment.approved', 'subscription.active', 'approved', 'paid'];
    const inactiveEvents = ['subscription.canceled', 'subscription.past_due', 'refunded', 'chargeback'];

    const usersRef = db.collection('users');
    const snapshot = await usersRef.where('email', '==', email).get();

    if (snapshot.empty) {
      console.warn(`Cakto Webhook: No user found with email ${email}`);
      res.status(404).send('Not Found: User not found');
      return;
    }

    const userDoc = snapshot.docs[0];

    if (activeEvents.includes(event)) {
      await userDoc.ref.update({ subscriptionStatus: 'active' });
      console.log(`Updated user ${email} subscription to active`);
    } else if (inactiveEvents.includes(event)) {
      await userDoc.ref.update({ subscriptionStatus: 'inactive' });
      console.log(`Updated user ${email} subscription to inactive`);
    } else {
      console.log(`Cakto Webhook: Unhandled event ${event}`);
    }

    res.status(200).json({ received: true });
  } catch (err: any) {
    console.error(`Error processing Cakto webhook: ${err.message}`);
    res.status(500).send('Internal Server Error');
  }
});

import { GoogleGenAI } from '@google/genai';
import Groq from 'groq-sdk';

const SYSTEM_PROMPT = `
Você é um Especialista em Currículos de Alto Padrão.
Seu trabalho é organizar as informações em um formato JSON, focado em ALTA LEGIBILIDADE.
NUNCA crie blocos de texto gigantes. O texto deve ser conciso e equilibrado.

REGRAS DE CONTEÚDO E FORMATAÇÃO (CRÍTICAS):
1. Perfil Profissional: Texto DIRETO E SUCINTO (máximo de 3 frases curtas). Nada de parágrafos enormes.
2. Experiência: Transcreva as experiências usando marcadores (bullet points). Crie de 2 a 4 bullet points CURTOS por cargo. NUNCA crie blocos monolíticos de texto. USE A QUEBRA DE LINHA ("\\n") para separar cada ponto.
3. Habilidades: Limite a no máximo 6-8 habilidades importantes, nomes curtos (ex: "Excel Avançado").
4. Fidelidade aos dados factuais: NUNCA altere ou invente Nomes de Instituições, Empresas ou Cargos. Transcreva com fidelidade. Sua liberdade está em MELHORAR as DESCRIÇÕES de atividades para deixá-las corporativas e persuasivas.
5. Seções Extras (Customizadas): Se o currículo possuir outras categorias (ex: Idiomas, Projetos, Publicações, Soft Skills), agrupe no campo "customSections", cada seção deve ter "name" (como 'Idiomas') e em 'items', coloque 'title' (o idioma/curso/projeto) e, se aplicável, 'description' (nível ou detalhe).
6. Omitir 'id' de arrays.

Preencha as informações necessárias com textos enxutos. Certifique-se de que o texto não transborde, mantendo harmonia em 1 página. Retorne em português perfeito.
Responda OBRIGATORIAMENTE com um JSON válido correspondente a este schema:
{
  "personalInfo": { "fullName": "", "jobTitle": "", "email": "", "phone": "", "location": "", "summary": "" },
  "experience": [{ "company": "", "position": "", "startDate": "", "endDate": "", "description": "" }],
  "education": [{ "institution": "", "degree": "", "startDate": "", "endDate": "" }],
  "courses": [{ "name": "", "institution": "" }],
  "skills": [{ "name": "" }],
  "customSections": [{
    "name": "Idiomas",
    "items": [{ "title": "Inglês", "subtitle": "Avançado", "description": "Comunicação e leitura técnica" }]
  }]
}
`;

app.post('/api/import-resume', async (req, res) => {
  try {
    const { text, images } = req.body;
    
    let parsedData = null;

    if (images && images.length > 0) {
      // Rout to Gemini
      console.log('Routing to Gemini (Image detected)');
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const parts: any[] = [
        { text: `${SYSTEM_PROMPT}\n\nAnalise as imagens e textos fornecidos (podem ser currículos, perfis do linkedin, certificados). Extraia e consolide as informações, mas não apenas transcreva. REESCREVA E OTIMIZE ativamente as informações utilizando uma linguagem corporativa profunda, persuasiva e orientada para resultados. Transforme o conteúdo consolidado no formato JSON estrito.\n\nTexto extraído opcional: ${text || ''}` }
      ];

      for (const img of images) {
        parts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts },
        config: {
          responseMimeType: "application/json",
          temperature: 0.5,
        }
      });
      parsedData = JSON.parse(response.text || '{}');

    } else {
      // Route to Groq
      console.log('Routing to Groq (Text only)');
      const groq = new Groq({ apiKey: process.env.VITE_GROQ_API_KEY });
      const userPrompt = `Analise o(s) seguinte(s) texto(s) extraído(s) de currículo(s) ou perfil(is) e transforme-os no JSON solicitado. Você precisará consolidar as informações caso haja mais de um arquivo. Reescreva e otimize as informações ativamente com linguagem corporativa persuasiva e focada em resultados. Adicione verbos de ação:\n\n${text}`;

      const response = await groq.chat.completions.create({
         model: "llama-3.3-70b-versatile",
         messages: [
           { role: "system", content: SYSTEM_PROMPT },
           { role: "user", content: userPrompt }
         ],
         temperature: 0.5,
         max_tokens: 4096,
         response_format: { type: "json_object" }
      });
      
      parsedData = JSON.parse(response.choices[0]?.message?.content || '{}');
    }

    res.json(parsedData);
  } catch (err: any) {
    console.error('Error importing resume:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/edit-resume', async (req, res) => {
  try {
    const { resumeJson, prompt } = req.body;
    
    console.log('Routing edit-resume to Groq');
    const groq = new Groq({ apiKey: process.env.VITE_GROQ_API_KEY });
    
    const userPrompt = `O usuário possui este currículo:\n${JSON.stringify(resumeJson)}\n\nO cliente pediu para refazer/editar o currículo com as seguintes instruções:\n"${prompt}"\n\nAplique as edições solicitadas pelo cliente e retorne o currículo INTEIRO atualizado no formato JSON estrito fornecido pelo system prompt.`;

    const response = await groq.chat.completions.create({
       model: "llama-3.3-70b-versatile",
       messages: [
         { role: "system", content: SYSTEM_PROMPT },
         { role: "user", content: userPrompt }
       ],
       temperature: 0.5,
       max_tokens: 4096,
       response_format: { type: "json_object" }
    });
    
    const parsedData = JSON.parse(response.choices[0]?.message?.content || '{}');
    res.json(parsedData);
  } catch (err: any) {
    console.error('Error editing resume:', err);
    res.status(500).json({ error: err.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(process.cwd(), 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
