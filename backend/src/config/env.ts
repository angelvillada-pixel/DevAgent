// =============================================================================
// CONFIGURACIÓN DE VARIABLES DE ENTORNO
// =============================================================================

import dotenv from 'dotenv';

dotenv.config();

// Configuración de MongoDB
export const mongodbConfig = {
  uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-agent',
  options: {
    retryWrites: true,
    w: 'majority' as const,
  },
};

// Configuración de Redis (soporta URL completa o host/port)
export const redisConfig = {
  url: process.env.REDIS_URL || '',
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
};

// Configuración de APIs de IA
export const aiConfig = {
  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    model: 'gpt-3.5-turbo',
  },
  cohere: {
    apiKey: process.env.COHERE_API_KEY || '',
  },
  huggingface: {
    apiKey: process.env.HUGGINGFACE_API_KEY || '',
  },
};

// Configuración del servidor
export const serverConfig = {
  port: parseInt(process.env.PORT || '3001', 10),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
};