# 🤖 AI Developer Agent

## Descripción

Este proyecto es un asistente de IA orientado a desarrolladores que orchestra múltiples modelos de IA usando LangChain. El sistema detecta el tipo de consulta y enruta al modelo más apropiado.

### Características Principales

- **Frontend**: Next.js 14 con React y TypeScript
- **Backend**: Express.js con TypeScript
- **Base de datos**: MongoDB Atlas (plan gratuito)
- **Caché**: Redis local
- **IA**: Orquestación de GPT-3.5, Cohere, HuggingFace y Stable Diffusion

## Arquitectura

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Next.js     │────▶│   Express    │────▶│  MongoDB     │
│  Frontend   │     │   Backend    │     │   Atlas      │
└──────────────┘     └──────┬───────┘     └──────────────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼            ▼
         ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐
         │ GPT-3.5 │  │ Cohere  │  │ Hugging │  │ Stable  │
         │ (Code)  │  │ (Class) │  │   Face  │  │Diffusion │
         └─────────┘  └─────────┘  └─────────┘  └─────────┘
              │            │            │            │
              └────────────┴────────────┴────────────┘
                           │
                           ▼
                    ┌─────────────┐
                    │    Redis    │
                    │   (Cache)   │
                    └─────────────┘
```

## Requisitos Previos

- Node.js 18+ 
- npm o yarn
- MongoDB Atlas (cuenta gratuita)
- Redis (local o Docker)
- API keys de los servicios de IA

## Instalación

### 1. Clonar el proyecto

```bash
git clone <repo-url>
cd mvp
```

### 2. Configurar el backend

```bash
cd backend

# Copiar el archivo de ejemplo de variables de entorno
copy .env.example .env

# Editar .env con tus credenciales:
# - MONGODB_URI
# - REDIS_HOST, REDIS_PORT
# - OPENAI_API_KEY
# - COHERE_API_KEY
# - HUGGINGFACE_API_KEY
```

### 3. Instalar dependencias del backend

```bash
npm install
```

### 4. Configurar el frontend

```bash
cd ../frontend
npm install
```

## Ejecutar el Proyecto

### Opción 1: Ejecutar manualmente

**Backend (terminal 1):**
```bash
cd backend
npm run dev
```
El backend estará en http://localhost:3001

**Frontend (terminal 2):**
```bash
cd frontend
npm run dev
```
El frontend estará en http://localhost:3000

### Opción 2: Scripts convenientes (package.json raíz)

```bash
# Instalar todas las dependencias
npm run install:all

# Ejecutar backend y frontend
npm run dev
```

## Configuración de Servicios

### MongoDB Atlas

1. Ve a https://www.mongodb.com/cloud/atlas
2. Crea una cuenta y un cluster gratuito
3. Crea un usuario de base de datos
4. Copia la URI de conexión
5. Reemplaza `<password>` en MONGODB_URI

### Redis

**Con Docker:**
```bash
docker run -d -p 6379:6379 redis
```

**Sin Docker (Windows):**
1. Descarga Redis de https://redis.io/download
2. Ejecuta `redis-server.exe`

### APIs de IA

| Servicio | URL de registro | Plan gratuito |
|----------|-----------------|---------------|
| OpenAI | platform.openai.com | $18 crédito inicial |
| Cohere | cohere.com | 100k tokens/mes |
| HuggingFace | huggingface.co | Modelos ilimitados |

## Uso del Agente

### Enviar consulta

```bash
curl -X POST http://localhost:3001/api/chat \
  -H "Content-Type: application/json" \
  -d '{"query": "Escribe una función en JS para sumar números"}'
```

### Ver historial

```bash
curl http://localhost:3001/api/history
```

### Ver estado

```bash
curl http://localhost:3001/api/health
```

## Rutas de la API

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | /api/chat | Enviar consulta al agente |
| GET | /api/history | Ver historial de consultas |
| GET | /api/stats | Estadísticas de uso |
| GET | /api/health | Estado del servidor |
| POST | /api/cache/clear | Limpiar caché de Redis |

## Tipos de Consulta

El agente detecta automáticamente el tipo:

- **Código** → GPT-3.5 (keywords: code, function, debug, etc.)
- **Clasificación** → Cohere (keywords: classify, categorize, sentiment, etc.)
- **Análisis de texto** → HuggingFace (keywords: analyze, extract, summarize, etc.)
- **Imágenes** → Stable Diffusion (keywords: draw, image, generate, etc.)

## Estructura del Proyecto

```
mvp/
├── backend/
│   ├── src/
│   │   ├── config/env.ts      # Configuración de variables
│   │   ├── models/Query.ts    # Modelo de MongoDB
│   │   ├── routes/api.ts      # Rutas de la API
│   │   ├── services/
│   │   │   ├── aiService.ts   # Orquestador de IAs
│   │   │   ├── cacheService.ts# Caché con Redis
│   │   │   └── dbService.ts   # Operaciones MongoDB
│   │   └── index.ts           # Punto de entrada
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx       # Página principal
│   │   │   ├── layout.tsx     # Layout base
│   │   │   └── globals.css    # Estilos globales
│   │   └── components/        # Componentes React
│   ├── package.json
│   ├── tsconfig.json
│   └── next.config.js
├── SPEC.md                    # Especificación del proyecto
└── README.md                  # Este archivo
```

## Variables de Entorno

Ver `backend/.env.example` para ver todas las variables requeridas.

## Tecnologías Utilizadas

- **Frontend**: Next.js 14, React 18, TypeScript
- **Backend**: Express.js, Node.js, TypeScript
- **Base de datos**: MongoDB + Mongoose
- **Caché**: Redis + ioredis
- **IA**: LangChain, OpenAI, Cohere, HuggingFace, Diffusers

## Notas de Desarrollo

- El proyecto usa TypeScript en ambos frontend y backend
- Los estilos usan CSS-in-JS básico para simplicidad
- El frontend incluyetips interactivos para el usuario
- La caché de Redis tiene un TTL de 1 hora por defecto
- Las consultas se guardan en MongoDB para historial

## Licencia

MIT