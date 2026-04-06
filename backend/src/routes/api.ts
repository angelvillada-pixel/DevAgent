// =============================================================================
// RUTAS DE LA API DEL AGENTE ORQUESTADOR
// =============================================================================

import { Router, Request, Response } from 'express';
import { processQuery, checkConfiguration } from '../services/aiService.js';
import { cacheService } from '../services/cacheService.js';
import { saveQuery, getQueryHistory, getUsageStats } from '../services/dbService.js';

const router = Router();

// =============================================================================
// RUTA: POST /api/chat
// =============================================================================
router.post('/chat', async (req: Request, res: Response) => {
  try {
    const { query, userId } = req.body;

    if (!query || typeof query !== 'string') {
      res.status(400).json({ error: 'La consulta es obligatoria' });
      return;
    }

    const trimmedQuery = query.trim();
    if (trimmedQuery.length === 0) {
      res.status(400).json({ error: 'Consulta vacía' });
      return;
    }

    console.log('[POST /api/chat] Query recibida:', trimmedQuery);

    console.log('\n🔵 Nueva consulta:', trimmedQuery.substring(0, 50) + '...');

    // Verificar caché
    const cachedResponse = await cacheService.get(trimmedQuery);

    if (cachedResponse) {
      console.log('📦 Cache hit');
      res.json({
        success: true,
        request_id: cachedResponse.request_id || 'cached',
        orchestrator: {
          task_type: cachedResponse.queryType,
          selected_model: cachedResponse.modelUsed,
          final_answer: cachedResponse.response
        },
        reasoning: cachedResponse.reasoning || { analysis: 'From cache', model_used: 'cache', tokens_used: 0 },
        cached: true,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // Procesar con el orquestador + razonamiento
    console.log('🤖 Procesando con Orquestador + Agente de Razonamiento...');
    const result = await processQuery(trimmedQuery);

    console.log('[POST /api/chat] Llamando saveQuery...');
    // Guardar en MongoDB
    await saveQuery({
      request_id: result.request_id,
      user_message: trimmedQuery,
      task_type: result.orchestrator.task_type,
      selected_model: result.orchestrator.selected_model,
      final_answer: result.orchestrator.final_answer,
      reasoning_analysis: result.reasoning.analysis,
    });
    console.log('[POST /api/chat] saveQuery completado');

    // Guardar en caché
    await cacheService.set(trimmedQuery, {
      response: result.orchestrator.final_answer,
      modelUsed: result.orchestrator.selected_model,
      queryType: result.orchestrator.task_type,
      request_id: result.request_id,
      reasoning: result.reasoning,
    });

    // Devolver respuesta estructurada
    res.json({
      success: true,
      ...result,
      cached: false,
      timestamp: new Date().toISOString(),
    });

  } catch (error: any) {
    console.error('❌ Error:', error);
    res.status(500).json({
      error: 'Error interno',
      message: error.message
    });
  }
});

// =============================================================================
// RUTA: GET /api/history
// =============================================================================
router.get('/history', async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const queryType = req.query.type as string | undefined;
    const userId = req.query.userId as string | undefined;

    const history = await getQueryHistory(limit, queryType, userId);

    res.json({
      success: true,
      count: history.length,
      data: history,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// =============================================================================
// RUTA: GET /api/stats
// =============================================================================
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const stats = await getUsageStats();
    res.json({ success: true, stats });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// =============================================================================
// RUTA: GET /api/health
// =============================================================================
router.get('/health', (req: Request, res: Response) => {
  const configStatus = checkConfiguration();

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    services: {
      mongodb: 'connected',
      redis: cacheService.isAvailable() ? 'connected' : 'disconnected',
    },
    aiConfiguration: {
      openai: configStatus.openai ? 'configured' : 'missing',
      cohere: configStatus.cohere ? 'configured' : 'missing',
      huggingface: configStatus.huggingface ? 'configured' : 'missing',
      groq: configStatus.groq ? 'configured' : 'missing',
    }
  });
});

// =============================================================================
// RUTA: POST /api/cache/clear
// =============================================================================
router.post('/cache/clear', async (req: Request, res: Response) => {
  try {
    await cacheService.clear();
    res.json({ success: true, message: 'Caché limpiada' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;