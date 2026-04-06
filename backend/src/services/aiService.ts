import { ChatOpenAI } from "@langchain/openai";
import { CohereClient } from "cohere-ai";
import { HfInference } from "@huggingface/inference";
import Groq from "groq-sdk";
import { runReasoningAgent, OrchestratorOutput } from "./reasoningService.js";
import { metaRouterService } from "./metaRouterService.js";
import { classifyWithCohere } from "./classificationService.js";

import { v4 as uuidv4 } from "uuid";
import { aiConfig } from "../config/env.js";

const gpt = new ChatOpenAI({
  openAIApiKey: aiConfig.openai.apiKey,
  modelName: "gpt-3.5-turbo",
  temperature: 0.3,
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const cohereClient = new CohereClient({ token: aiConfig.cohere.apiKey });
const hf = new HfInference(aiConfig.huggingface.apiKey);

interface InternalClassification {
  task_type: string;
  complexity: "low" | "medium" | "high";
  language: string;
  selected_model: string;
  reason: string;
}

async function dispatchToModel(query: string, selectedModel: string): Promise<string> {
  
  switch (selectedModel) {
    case "GPT-3.5": {
      try {
        const res = await gpt.invoke(query);
        const content = typeof res.content === "string" ? res.content : JSON.stringify(res.content);
        if (!content.includes("quota") && !content.includes("exceeded") && !content.includes("429")) {
          return content;
        }
        console.warn("GPT quota exceeded, using Groq fallback");
      } catch (e: any) {
        console.warn("GPT failed, trying Groq fallback:", e.message);
      }

      try {
        const groqResponse = await groq.chat.completions.create({
          model: "llama-3.1-8b-instant",
          messages: [
            { role: "system", content: "Eres un asistente de programación útil. Proporciona código limpio y bien documentado." },
            { role: "user", content: query }
          ],
          max_tokens: 1000,
          temperature: 0.3,
        });
        return groqResponse.choices[0]?.message?.content ?? "No response from Groq fallback.";
      } catch (groqError: any) {
        return `❌ Error: GPT y Groq no disponibles.\n\nDetalles:\n- GPT: Cuota excedida\n- Groq: ${groqError.message}`;
      }
    }
    case "Cohere": {
      try {
        const res = await cohereClient.chat({
          model: 'command-r-plus',
          message: query,
          maxTokens: 300,
        });
        return res.message?.content ?? "No response from Cohere.";
      } catch (e: any) {
        try {
          const groqRes = await groq.chat.completions.create({
            model: "llama-3.1-8b-instant",
            messages: [{ role: "user", content: query }],
            max_tokens: 500,
          });
          return groqRes.choices[0]?.message?.content ?? "No response from fallback.";
        } catch (fallbackError: any) {
          return `Error: ${e.message}`;
        }
      }
    }
    case "HuggingFace": {
      try {
        const res = await hf.summarization({ model: "facebook/bart-large-cnn", inputs: query });
        return res.summary_text ?? "No response from HuggingFace.";
      } catch (e: any) {
        return `Error HuggingFace: ${e.message}`;
      }
    }
    case "Stable Diffusion":
      return "Image generation pending - use dedicated endpoint.";
    default:
      try {
        const groqResponse = await groq.chat.completions.create({
          model: "llama-3.1-8b-instant",
          messages: [{ role: "user", content: query }],
          max_tokens: 1000,
        });
        return groqResponse.choices[0]?.message?.content ?? "No response.";
      } catch (e: any) {
        return `Error: ${e.message}`;
      }
  }
}

export interface AgentResponse {
  request_id: string;
  orchestrator: {
    task_type: string;
    selected_model: string;
    final_answer: string;
  };
  reasoning: { analysis: string; model_used: string; tokens_used: number };
}

export async function processQuery(userMessage: string): Promise<AgentResponse> {
  const request_id = uuidv4();

  // 1. Clasificación con Cohere
  const cohereClassification = await classifyWithCohere(userMessage);

  // 2. MetaRouter para decidir el modelo
  const selectedModel = metaRouterService(userMessage);

  // 3. Mapear resultado de Cohere al formato interno
  const classification: InternalClassification = {
    task_type: cohereClassification.category,
    complexity: cohereClassification.confidence > 0.8 ? 'high' : 'medium',
    language: /[áéíóúñ¿¡]/.test(userMessage) ? 'es' : 'en',
    selected_model: selectedModel,
    reason: cohereClassification.routing_reason,
  };

  // 4. Dispatch al modelo correcto (con fallback Groq)
  const finalAnswer = await dispatchToModel(userMessage, selectedModel);

  // 5. Build orchestrator payload
  const orchestratorOutput: OrchestratorOutput = {
    request_id,
    input: { user_message: userMessage },
    classification: {
      task_type: classification.task_type,
      complexity: classification.complexity,
      language: classification.language,
    },
    routing: {
      handled_by: 'CohereClassificationAgent + HuggingFaceExecutionAgent',
      selected_model: classification.selected_model,
      reason: classification.reason,
    },
    action: {
      type: 'respond',
      priority: cohereClassification.confidence > 0.8 ? 'high' : 'normal',
    },
    output: { final_answer: finalAnswer },
  };

  // 6. Reasoning Agent (Groq)
  let reasoningResult = { analysis: "Reasoning agent not available", model_used: "none", tokens_used: 0 };

  try {
    const reasonResult = await runReasoningAgent(orchestratorOutput);
    reasoningResult = { 
      analysis: reasonResult.reasoning_analysis, 
      model_used: reasonResult.model_used, 
      tokens_used: reasonResult.tokens_used 
    };
  } catch (e: any) {
    console.warn("Reasoning agent error:", e.message);
  }

  return {
    request_id,
    orchestrator: {
      task_type: classification.task_type,
      selected_model: classification.selected_model,
      final_answer: finalAnswer,
    },
    reasoning: {
      analysis: reasoningResult.analysis,
      model_used: reasoningResult.model_used,
      tokens_used: reasoningResult.tokens_used,
    },
  };
}

export function checkConfiguration() {
  return {
    openai: !!aiConfig.openai.apiKey,
    cohere: !!aiConfig.cohere.apiKey,
    huggingface: !!aiConfig.huggingface.apiKey,
    groq: !!process.env.GROQ_API_KEY,
  };
}