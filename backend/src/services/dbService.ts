// =============================================================================
// SERVICIO DE BASE DE DATOS - MONGODB ATLAS
// =============================================================================
// Este servicio maneja la conexión con MongoDB Atlas y las operaciones CRUD
// para almacenar consultas y respuestas del agente.
// =============================================================================

import mongoose from 'mongoose';
import { mongodbConfig } from '../config/env.js';
import { Query, IQuery } from '../models/Query.js';

// =============================================================================
// CONEXIÓN A MONGODB ATLAS
// =============================================================================
// Inicializa la conexión con MongoDB usando la URI proporcionada.
// El plan gratuito de MongoDB Atlas permite hasta 512MB de almacenamiento.
// =============================================================================
export async function connectToMongoDB(): Promise<void> {
  try {
    // Opciones de conexión para el plan gratuito
    const options = {
      maxPoolSize: 10,           // Máximo de conexiones simultáneas
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    // Conectar a MongoDB Atlas
    await mongoose.connect(mongodbConfig.uri, options);
    console.log('✅ Conectado a MongoDB Atlas correctamente');

    mongoose.connection.on('connected', () => console.log('[MongoDB] Conectado'));

    // Evento de desconexión
    mongoose.connection.on('disconnected', () => {
      console.log('⚠️ Desconectado de MongoDB');
    });

    // Manejo de errores de conexión
    mongoose.connection.on('error', (err) => {
      console.error('❌ Error de conexión MongoDB:', err.message);
    });

  } catch (error: any) {
    console.error('❌ Error al conectar con MongoDB:', error.message);
    // En desarrollo,，我们可以尝试 conexión local
    if (process.env.NODE_ENV !== 'production') {
      console.log('🔄 Intentando conexión local...');
      await mongoose.connect('mongodb://localhost:27017/ai-agent');
    }
  }
}

// =============================================================================
// CERRAR CONEXIÓN
// =============================================================================
export async function disconnectFromMongoDB(): Promise<void> {
  await mongoose.disconnect();
  console.log('🔌 Desconectado de MongoDB');
}

// =============================================================================
// GUARDAR CONSULTA Y RESPUESTA
// =============================================================================
// Guarda un registro de la consulta del usuario junto con la respuesta
// del agente y el modelo utilizado.
// =============================================================================
export async function saveQuery(data: {
  request_id: string;
  user_message: string;
  selected_model: string;
  final_answer: string;
  reasoning_analysis: string;
  task_type: string;
}) {
  try {
    console.log('[saveQuery] Iniciando guardado...');
    console.log('[saveQuery] Data recibida:', JSON.stringify(data));

    if (mongoose.connection.readyState !== 1) {
      console.error('[saveQuery] MongoDB no conectado, readyState:', mongoose.connection.readyState);
      throw new Error('MongoDB not connected');
    }

    console.log('[saveQuery] Creando documento...');
    const saved = await Query.create({
      request_id: data.request_id,
      user_message: data.user_message,
      task_type: data.task_type,
      selected_model: data.selected_model,
      final_answer: data.final_answer,
      reasoning_analysis: data.reasoning_analysis,
    });
    console.log('[saveQuery] ✅ Guardado con ID:', saved._id);
    return saved;
  } catch (error) {
    console.error('[saveQuery] ❌ Error:', error);
    throw error;
  }
}

// =============================================================================
// OBTENER HISTORIAL DE CONSULTAS
// =============================================================================
// Recupera las consultas anteriores desde la base de datos.
// Opcionalmente filtra por tipo de consulta o usuario.
// =============================================================================
export async function getQueryHistory(limit: number = 50, queryType?: string, userId?: string): Promise<any[]> {
  try {
    const data = await Query.find({}).sort({ createdAt: -1 }).limit(50).lean();
    console.log('[getHistory] Documentos encontrados:', data.length);
    return data;
  } catch (error) {
    console.error('[getHistory] Error:', error);
    return [];
  }
}

// =============================================================================
// OBTENER CONSULTA POR ID
// =============================================================================
export async function getQueryById(id: string): Promise<IQuery | null> {
  try {
    return await Query.findById(id).exec();
  } catch (error: any) {
    console.error('❌ Error al buscar consulta:', error.message);
    return null;
  }
}

// =============================================================================
// ELIMINAR CONSULTA POR ID
// =============================================================================
export async function deleteQuery(id: string): Promise<boolean> {
  try {
    const result = await Query.findByIdAndDelete(id).exec();
    return !!result;
  } catch (error: any) {
    console.error('❌ Error al eliminar consulta:', error.message);
    return false;
  }
}

// =============================================================================
// ESTADÍSTICAS DE USO
// =============================================================================
// Obtiene estadísticas del uso del agente: total de consultas,
// distribución por modelo, distribución por tipo, etc.
// =============================================================================
export async function getUsageStats(): Promise<{
  total: number;
  byModel: Record<string, number>;
  byType: Record<string, number>;
}> {
  try {
    const total = await Query.countDocuments().exec();

    // Distribución por modelo
    const byModel = await Query.aggregate([
      { $group: { _id: '$selected_model', count: { $sum: 1 } } }
    ]);
    const modelStats = byModel.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {} as Record<string, number>);

    // Distribución por tipo de consulta
    const byType = await Query.aggregate([
      { $group: { _id: '$task_type', count: { $sum: 1 } } }
    ]);
    const typeStats = byType.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {} as Record<string, number>);

    return {
      total,
      byModel: modelStats,
      byType: typeStats,
    };
  } catch (error: any) {
    console.error('❌ Error al obtener estadísticas:', error.message);
    return { total: 0, byModel: {}, byType: {} };
  }
}