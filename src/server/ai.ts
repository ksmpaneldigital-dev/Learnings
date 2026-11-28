import { GoogleGenAI, Type } from '@google/genai';
import type { Language } from '../types.ts';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment. Set it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MODEL = 'gemini-4-hydrogen';

export async function runAiChat(params: {
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  language: Language;
  subjectContext?: string;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<string> {
  const ai = getClient();
  const langLabel = params.language === 'km' ? 'Khmer (ភាសាខ្មែរ) with clear math/science notation' : 'English';
  const systemInstruction = `You are KIKSMA AI Tutor, an encouraging, rigorous Cambodian educational tutor for KIKSMA Learning.
Respond primarily in ${langLabel}.
${params.subjectContext ? `Current lesson/subject context: ${params.subjectContext}` : ''}
Provide clear, step-by-step educational explanations tailored to high school students (Grades 7-12). Use clean formatting with numbered steps and concise takeaways.`;

  const historyText = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`)
    .join('\n');

  const promptText = historyText
    ? `${historyText}\nStudent: ${params.message}`
    : params.message;

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (params.imageBase64 && params.imageMimeType) {
    parts.push({
      inlineData: {
        mimeType: params.imageMimeType,
        data: params.imageBase64,
      },
    });
  }
  parts.push({ text: promptText });

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: { parts },
    config: {
      systemInstruction,
    },
  });

  return response.text?.trim() || 'Unable to generate a response right now.';
}

export async function runAiSolve(params: {
  problem: string;
  subject: string;
  language: Language;
  imageBase64?: string;
  imageMimeType?: string;
}) {
  const ai = getClient();
  const langLabel = params.language === 'km' ? 'Khmer (ភាសាខ្មែរ)' : 'English';

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (params.imageBase64 && params.imageMimeType) {
    parts.push({
      inlineData: {
        mimeType: params.imageMimeType,
        data: params.imageBase64,
      },
    });
  }
  parts.push({
    text: `Subject: ${params.subject}\nProblem: ${params.problem}\nLanguage: ${langLabel}\nSolve step by step with formulas, clear reasoning, and a final verified answer.`,
  });

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: { parts },
    config: {
      systemInstruction: `You are KIKSMA Exercise Solver. Return a structured JSON solution in ${langLabel}.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          givenData: { type: Type.ARRAY, items: { type: Type.STRING } },
          formulaUsed: { type: Type.STRING },
          steps: { type: Type.ARRAY, items: { type: Type.STRING } },
          finalAnswer: { type: Type.STRING },
          studyTip: { type: Type.STRING },
        },
        required: ['title', 'steps', 'finalAnswer'],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function runAiSummarize(params: {
  title: string;
  content: string;
  language: Language;
}) {
  const ai = getClient();
  const langLabel = params.language === 'km' ? 'Khmer (ភាសាខ្មែរ)' : 'English';

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Summarize this lesson titled "${params.title}" in ${langLabel}:\n\n${params.content}`,
    config: {
      systemInstruction: `You are KIKSMA Lesson Summarizer. Provide concise study notes in ${langLabel}.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          memorizeTip: { type: Type.STRING },
        },
        required: ['summary', 'keyPoints', 'memorizeTip'],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function runAiGenerateQuestions(params: {
  topic: string;
  subject: string;
  count: number;
  language: Language;
}) {
  const ai = getClient();
  const safeCount = Math.min(Math.max(params.count || 3, 1), 6);
  const langLabel = params.language === 'km' ? 'Khmer (ភាសាខ្មែរ)' : 'English';

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Generate ${safeCount} multiple-choice practice questions on "${params.topic}" in subject "${params.subject}". Write all questions, options, and explanations in ${langLabel}.`,
    config: {
      systemInstruction: 'You are an expert Cambodian curriculum exam author. Produce accurate, unambiguous practice questions.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            prompt: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctIndex: { type: Type.INTEGER },
            explanation: { type: Type.STRING },
          },
          required: ['prompt', 'options', 'correctIndex', 'explanation'],
        },
      },
    },
  });

  return JSON.parse((response.text ?? '[]').trim());
}
