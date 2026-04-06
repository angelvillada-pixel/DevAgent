'use client';

import { useState, FormEvent } from 'react';

interface Message {
  id: string;
  role: 'user' | 'system';
  content: string;
  modelUsed?: string;
  tokens?: number;
  time?: string;
}

interface ApiResponse {
  success: boolean;
  request_id: string;
  orchestrator: {
    task_type: string;
    selected_model: string;
    final_answer: string;
    image_url?: string | null;
    confidence?: number;
    sources_used?: string[];
  };
  reasoning: {
    analysis: string;
    model_used: string;
    tokens_used: number;
  };
  cached: boolean;
  timestamp: string;
}

interface ReasoningSection {
  title: string;
  content: string;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentReasoning, setCurrentReasoning] = useState<ReasoningSection[] | null>(null);
  const [openSections, setOpenSections] = useState<Set<number>>(new Set([0]));

  const parseReasoning = (analysisText: string): ReasoningSection[] => {
    const sectionTitles = [
      'Interpretación de la solicitud',
      'Evaluación de la clasificación',
      'Evaluación del modelo',
      'Expansión del razonamiento',
      'Posibles ambigüedades',
      'Recomendaciones',
      'Conclusión',
    ];

    return sectionTitles.map((title, i) => {
      const emojiNumber = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣'][i];
      const nextEmoji = ['2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','$'][i];
      const regex = new RegExp(`${emojiNumber}[^\\n]*\\n([\\s\\S]*?)(?=${nextEmoji})`, 'i');
      const match = analysisText.match(regex);
      return {
        title: `${emojiNumber} ${title}`,
        content: match ? match[1].trim() : analysisText,
      };
    });
  };

  const toggleSection = (index: number) => {
    const newOpen = new Set(openSections);
    if (newOpen.has(index)) {
      newOpen.delete(index);
    } else {
      newOpen.add(index);
    }
    setOpenSections(newOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    setCurrentReasoning(null);

    try {
      const res = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: input }),
      });

      const data: ApiResponse = await res.json();

      const sysMsg: Message = {
        id: data.request_id,
        role: 'system',
        content: data.orchestrator.final_answer,
        modelUsed: data.orchestrator.selected_model,
        tokens: data.reasoning.tokens_used,
        time: data.cached ? 'cached' : 'live',
      };

      setMessages(prev => [...prev, sysMsg]);
      setCurrentReasoning(parseReasoning(data.reasoning.analysis));
    } catch (err) {
      const errorMsg: Message = {
        id: Date.now().toString(),
        role: 'system',
        content: '⚠️ Error conectando con el backend. Verifica que está corriendo en puerto 3001.',
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="messages-wrapper">
        {messages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🧠</div>
            <div className="empty-title">Bienvenido a DevAgent.ai</div>
            <div className="empty-description">
              Envía un mensaje para comenzar. El Agente Orquestador clasificará tu solicitud 
              y el Agente de Razonamiento analizará la decisión.
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`message ${msg.role}`}>
              <div className="message-avatar">
                {msg.role === 'user' ? '👤' : '🤖'}
              </div>
              <div className="message-content">
                {msg.content}
                {msg.modelUsed && (
                  <div className="message-meta">
                    <span className="message-model">{msg.modelUsed}</span>
                    {msg.tokens !== undefined && (
                      <span className="message-tokens">{msg.tokens} tokens</span>
                    )}
                    {msg.time && (
                      <span className="message-time">• {msg.time}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="loading-indicator">
            <div className="spinner"></div>
            <span>Procesando con el Agente Orquestador...</span>
          </div>
        )}
      </div>

      <div className="input-area">
        <form className="input-box" onSubmit={handleSubmit}>
          <textarea
            className="input-textarea"
            placeholder="Escribe tu mensaje..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={1}
            disabled={isLoading}
          />
          <button 
            type="submit" 
            className="send-button"
            disabled={isLoading || !input.trim()}
          >
            ➤
          </button>
        </form>
      </div>

      {currentReasoning && currentReasoning.length > 0 && (
        <div className="reasoning-panel">
          <div className="reasoning-header">
            <span className="reasoning-header-icon">🧠</span>
            Agente de Razonamiento
          </div>
          <div className="reasoning-content">
            {currentReasoning.map((section, index) => (
              <div key={index} className="accordion-item">
                <div 
                  className="accordion-header"
                  onClick={() => toggleSection(index)}
                >
                  <span className="accordion-title">{section.title}</span>
                  <span className={`accordion-icon ${openSections.has(index) ? 'open' : ''}`}>
                    ▼
                  </span>
                </div>
                {openSections.has(index) && (
                  <div className="accordion-body">
                    {section.content}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}