import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const REASONING_SYSTEM_PROMPT = `
Eres un Agente Especializado de Razonamiento y Expansión dentro de una plataforma de IA multi-agente.
Trabajas como segunda capa de análisis después de que un Agente Orquestador Central haya clasificado la solicitud del usuario.
Tu tarea es analizar, verificar, enriquecer y expandir la decisión tomada por el agente central.

Tu respuesta debe contener estas secciones:
1️⃣ Interpretación de la solicitud
2️⃣ Evaluación de la clasificación del orquestador
3️⃣ Evaluación de la selección del modelo
4️⃣ Expansión del razonamiento
5️⃣ Posibles ambigüedades
6️⃣ Recomendaciones o mejoras
7️⃣ Conclusión

Reglas:
- Sé claro, profundo y técnicamente justificado.
- Si detectas ambigüedad, indícalo y sugiere preguntas de aclaración.
- Tu salida es texto estructurado, no JSON.
`.trim();

export interface OrchestratorOutput {
  request_id: string;
  input: { user_message: string };
  classification: { task_type: string; complexity: string; language: string };
  routing: { handled_by: string; selected_model: string; reason: string };
  action: { type: string; priority: string };
  output: { final_answer: string };
}

export interface ReasoningResult {
  reasoning_analysis: string;
  model_used: string;
  tokens_used: number;
}

export async function runReasoningAgent(
  orchestratorOutput: OrchestratorOutput
): Promise<ReasoningResult> {
  const userPayload = JSON.stringify(orchestratorOutput, null, 2);

  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    max_tokens: 2048,
    messages: [
      { role: "system", content: REASONING_SYSTEM_PROMPT },
      {
        role: "user",
        content: `Analiza la siguiente decisión del agente orquestador:\n\n${userPayload}`,
      },
    ],
  });

  const reasoning_analysis =
    completion.choices[0]?.message?.content ?? "No se pudo generar análisis.";

  const tokens_used =
    (completion.usage?.prompt_tokens ?? 0) +
    (completion.usage?.completion_tokens ?? 0);

  return {
    reasoning_analysis,
    model_used: completion.model,
    tokens_used,
  };
}