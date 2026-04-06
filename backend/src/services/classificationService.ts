import { CohereClient } from 'cohere-ai';

const cohere = new CohereClient({ token: process.env.COHERE_API_KEY });

const CLASSIFICATION_PROMPT = `
Eres el Agente de Clasificación y Enrutamiento dentro de una plataforma de IA multi-agente para desarrolladores.

Clasifica la consulta del usuario en una de estas categorías:
- code_generation → el usuario quiere que se escriba código
- code_debug → el usuario tiene un error o bug
- code_explanation → el usuario quiere entender cómo funciona algo
- text_classification → el usuario quiere clasificar o etiquetar datos
- text_analysis → el usuario quiere analizar, resumir, extraer o sintetizar información
  (keywords: resume, resumir, analiza, extrae, sintetiza, explica, describe)
- image_generation → el usuario quiere generar una imagen
- general_question → consulta general sin categoría técnica clara

Modelos recomendados por categoría:
- code_generation / code_debug / code_explanation → gpt-3.5-turbo
- text_classification → cohere/command
- text_analysis → huggingface/bart
- image_generation → stable-diffusion
- general_question → gpt-3.5-turbo

Responde ÚNICAMENTE con este JSON exacto, sin texto adicional:
{
  "category": "code_generation",
  "confidence": 0.95,
  "recommended_model": "gpt-3.5-turbo",
  "programming_language": "javascript",
  "keywords": ["función", "suma", "números"],
  "routing_reason": "Razón breve de la decisión."
}
`.trim();

export interface ClassificationResult {
  category: string;
  confidence: number;
  recommended_model: string;
  programming_language: string | null;
  keywords: string[];
  routing_reason: string;
}

export async function classifyWithCohere(userMessage: string): Promise<ClassificationResult> {
  try {
    const response = await cohere.chat({
      model: 'command-r-plus',
      message: `${CLASSIFICATION_PROMPT}\n\nConsulta del usuario: "${userMessage}"\n\nJSON:`,
      maxTokens: 300,
      temperature: 0.1,
    });

    const raw = response.message?.content?.trim() ?? '{}';

    try {
      const clean = raw.replace(/```json|```/g, '').trim();
      return JSON.parse(clean) as ClassificationResult;
    } catch {
      return {
        category: 'general_question',
        confidence: 0.5,
        recommended_model: 'gpt-3.5-turbo',
        programming_language: null,
        keywords: [],
        routing_reason: 'Clasificación por defecto (error de parseo).',
      };
    }
  } catch (e: any) {
    console.error("Cohere classification error:", e.message);
    // Fallback to default classification
    return {
      category: 'general_question',
      confidence: 0.5,
      recommended_model: 'gpt-3.5-turbo',
      programming_language: null,
      keywords: [],
      routing_reason: 'Clasificación por defecto (Cohere no disponible).',
    };
  }
}