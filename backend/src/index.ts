// =============================================================================
// PUNTO DE ENTRADA DEL SERVIDOR BACKEND
// =============================================================================
// Inicializa el servidor Express, conecta a MongoDB y Redis,
// y configura los middlewares y rutas.
// =============================================================================

import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { serverConfig } from './config/env.js';
import { connectToMongoDB, disconnectFromMongoDB } from './services/dbService.js';
import apiRoutes from './routes/api.js';

// =============================================================================
// INICIALIZAR APLICACIÓN EXPRESS
// =============================================================================
const app: Express = express();

// =============================================================================
// MIDDLEWARES
// =============================================================================
// Middleware para parsear JSON en las solicitudes
app.use(express.json());

// Middleware para permitir solicitudes desde el frontend (Next.js)
app.use(cors({
  origin: serverConfig.corsOrigin,
  credentials: true,
}));

// =============================================================================
// RUTAS DE LA API
// =============================================================================
// Montar todas las rutas bajo /api
app.use('/api', apiRoutes);

// =============================================================================
// RUTA RAÍZ
// =============================================================================
app.get('/', (req: Request, res: Response) => {
  res.json({
    name: 'AI Developer Agent API',
    version: '1.0.0',
    description: 'Backend con orquestación de IAs usando LangChain',
    endpoints: {
      chat: 'POST /api/chat',
      history: 'GET /api/history',
      stats: 'GET /api/stats',
      health: 'GET /api/health',
      cache: 'POST /api/cache/clear',
    },
    documentation: 'Envía consultas a /api/chat con formato: { "query": "tu pregunta" }'
  });
});

// =============================================================================
// MANEJO DE ERRORES 404 (RUTAS NO ENCONTRADAS)
// =============================================================================
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Ruta no encontrada',
    message: `La ruta ${req.method} ${req.path} no existe`,
    availableRoutes: ['/api/chat', '/api/history', '/api/stats', '/api/health']
  });
});

// =============================================================================
// MANEJO DE ERRORES GLOBALES
// =============================================================================
// Captura errores no manejados en el servidor
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('❌ Error no manejado:', err);
  res.status(500).json({
    error: 'Error interno del servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Algo salió mal'
  });
});

// =============================================================================
// INICIAR SERVIDOR
// =============================================================================
async function startServer() {
  try {
    // 1. Conectar a MongoDB Atlas
    await connectToMongoDB();

    // 2. Iniciar servidor Express
    app.listen(serverConfig.port, () => {
      console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   🤖 AI Developer Agent - Backend                       ║
║                                                          ║
║   Servidor ejecutándose en: http://localhost:${serverConfig.port}   ║
║                                                          ║
║   Rutas disponibles:                                     ║
║   - POST   /api/chat     → Enviar consulta               ║
║   - GET    /api/history  → Ver historial                 ║
║   - GET    /api/stats    → Ver estadísticas              ║
║   - GET    /api/health   → Estado del servidor          ║
║   - POST   /api/cache/clear → Limpiar caché             ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
      `);
    });

  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error);
    process.exit(1);
  }
}

// =============================================================================
// MANEJO DE SEÑALES DE TERMINACIÓN
// =============================================================================
// Cerrar conexiones gracefully cuando el proceso termina
process.on('SIGTERM', async () => {
  console.log('📧 Señal SIGTERM recibida, cerrando servidor...');
  await disconnectFromMongoDB();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('📧 Señal SIGINT recibida, cerrando servidor...');
  await disconnectFromMongoDB();
  process.exit(0);
});

// Iniciar el servidor
startServer();