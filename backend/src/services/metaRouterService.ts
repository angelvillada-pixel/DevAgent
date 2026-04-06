export function metaRouterService(query: string): string {
  const lowerQuery = query.toLowerCase();

  if (lowerQuery.includes("image") || lowerQuery.includes("draw") || lowerQuery.includes("generate image")) {
    return "Stable Diffusion";
  }

  if (lowerQuery.includes("code") || lowerQuery.includes("program") || lowerQuery.includes("javascript") || lowerQuery.includes("python")) {
    return "GPT-3.5";
  }

  if (lowerQuery.includes("classify") || lowerQuery.includes("sentiment") || lowerQuery.includes("analyze text")) {
    return "Cohere";
  }

  if (lowerQuery.includes("summarize") || lowerQuery.includes("translate") || lowerQuery.includes("nlp")) {
    return "HuggingFace";
  }

  // Default
  return "GPT-3.5";
}