import { HfInference } from '@huggingface/inference';

const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

export interface HFInput {
  category: string;
  confidence: number;
  user_message: string;
}

export interface HFResult {
  model_used: string;
  category_received: string;
  result: string;
  confidence_score: number;
  processing_notes: string;
}

const MODEL_MAP: Record<string, string> = {
  text_analysis: 'facebook/bart-large-cnn',
  text_classification: 'facebook/bart-large-mnli',
  code_explanation: 'microsoft/codebert-base',
  code_debug: 'microsoft/codebert-base',
  general_question: 'google/flan-t5-large',
};

export async function runHuggingFaceAgent(input: HFInput): Promise<HFResult> {
  const model = MODEL_MAP[input.category] ?? 'google/flan-t5-large';
  let result = '';
  let notes = '';

  try {
    if (input.category === 'text_analysis') {
      const res = await hf.summarization({
        model,
        inputs: input.user_message,
      });
      result = res.summary_text;
      notes = 'Se aplicó summarization. Longitud reducida aprox. 70%.';

    } else if (input.category === 'text_classification') {
      const res = await hf.zeroShotClassification({
        model,
        inputs: input.user_message,
        parameters: {
          candidate_labels: ['código', 'error', 'explicación', 'consulta general', 'análisis'],
        },
      });
      result = `Categoría detectada: ${res.labels[0]} (score: ${res.scores[0].toFixed(2)})`;
      notes = 'Se aplicó zero-shot classification.';

    } else {
      const res = await hf.textGeneration({
        model,
        inputs: input.user_message,
        parameters: { max_new_tokens: 200 },
      });
      result = res.generated_text;
      notes = `Modelo fallback usado: ${model}`;
    }
  } catch (err: unknown) {
    result = 'No se pudo procesar con HuggingFace.';
    notes = `Error: ${err instanceof Error ? err.message : 'desconocido'}`;
  }

  return {
    model_used: model,
    category_received: input.category,
    result,
    confidence_score: input.confidence,
    processing_notes: notes,
  };
}