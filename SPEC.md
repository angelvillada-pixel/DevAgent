# AI Agent Developer Assistant - Project Specification

## Project Overview
- **Project Name**: AI Developer Agent
- **Type**: Full-stack web application (Next.js + Express)
- **Core Functionality**: AI-powered assistant that routes user queries to different AI models based on query type
- **Target Users**: Developers needing AI assistance for coding, classification, text analysis, and image generation

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Next.js       │────▶│   Express API   │────▶│  MongoDB Atlas  │
│   Frontend      │     │   + LangChain   │     │                 │
└─────────────────┘     └────────┬────────┘     └─────────────────┘
                                 │
                    ┌────────────┼────────────┐
                    ▼            ▼            ▼            ▼
               ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐
               │ GPT-3.5 │  │ Cohere  │  │ Hugging │  │ Stable  │
               │(Code)   │  │(Classif)│  │  Face   │  │Diffusion│
               └─────────┘  └─────────┘  └─────────┘  └─────────┘
                    │
                    ▼
               ┌─────────┐
               │  Redis  │
               │ (Cache) │
               └─────────┘
```

## Technical Stack
- **Frontend**: Next.js 14 (React), TypeScript, Tailwind CSS
- **Backend**: Express.js, Node.js, TypeScript
- **Database**: MongoDB Atlas (free tier)
- **Cache**: Redis (local)
- **AI Orchestration**: LangChain

## UI/UX Specification

### Layout Structure
- **Header**: Logo + title, dark background
- **Main**: Split view - input form (left), response display (right)
- **Footer**: Minimal, status indicators

### Visual Design
- **Color Palette**:
  - Primary: `#0f172a` (dark slate)
  - Secondary: `#1e293b` (slate 800)
  - Accent: `#3b82f6` (blue 500)
  - Success: `#22c55e` (green 500)
  - Text: `#f8fafc` (slate 50)
  - Muted: `#94a3b8` (slate 400)
- **Typography**:
  - Font: JetBrains Mono for code, Inter for UI
  - Headings: 24px bold
  - Body: 16px regular
  - Code: 14px monospace
- **Spacing**: 8px base unit (0.5rem, 1rem, 1.5rem, etc.)
- **Effects**: Subtle glow on accent elements, smooth transitions

### Components
- Query input form with textarea
- Submit button with loading state
- Response display panel with syntax highlighting
- Loading spinner
- Error message display

## Functionality Specification

### Backend Routes
1. `POST /api/chat` - Main endpoint receiving queries
2. `GET /api/history` - Retrieve conversation history
3. `GET /api/health` - Health check endpoint

### Query Routing Logic
- **Code queries**: Detect keywords (function, class, algorithm, debug, etc.) → GPT-3.5
- **Classification**: Detect keywords (classify, categorize, predict, sentiment) → Cohere
- **Text analysis**: Detect keywords (analyze, extract, summarize, NER) → HuggingFace
- **Visualization**: Detect keywords (draw, image, generate, create image) → Stable Diffusion
- **Default**: GPT-3.5

### Data Model (MongoDB)
```javascript
{
  query: String,
  response: String,
  modelUsed: String,
  queryType: String,
  timestamp: Date,
  userId: String (optional)
}
```

### Redis Caching
- Key: `query:{hash of query}`
- TTL: 1 hour
- Store: response + model used

## File Structure
```
/mvp
├── frontend/           # Next.js app
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx
│   │   │   ├── layout.tsx
│   │   │   └── globals.css
│   │   └── components/
│   ├── package.json
│   └── tsconfig.json
├── backend/           # Express API
│   ├── src/
│   │   ├── index.ts
│   │   ├── routes/
│   │   ├── services/
│   │   ├── models/
│   │   └── config/
│   ├── package.json
│   └── tsconfig.json
└── README.md
```

## Acceptance Criteria
1. Frontend loads without errors
2. Form submits query to backend API
3. Backend routes query to correct AI based on type
4. Response displays in frontend
5. MongoDB stores query/response pairs
6. Redis caches repeated queries
7. Code includes comments explaining each step
8. All dependencies are free/open source