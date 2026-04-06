import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'DevAgent.ai - AI Developer Agent',
  description: 'Multi-model AI orchestration platform with reasoning agent',
  keywords: ['AI', 'developer', 'agent', 'orchestration', 'GPT', 'LangChain'],
};

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">🤖</div>
        <span className="sidebar-title">DevAgent.ai</span>
      </div>

      <nav className="sidebar-nav">
        <a className="nav-item active">
          <span className="nav-icon">💬</span>
          Chat
        </a>
        <a className="nav-item">
          <span className="nav-icon">📜</span>
          Historial
        </a>
        <a className="nav-item">
          <span className="nav-icon">⚙️</span>
          Configuración
        </a>
      </nav>

      <div className="sidebar-footer">
        <div className="status-item">
          <span className="status-dot connected"></span>
          MongoDB Atlas
        </div>
        <div className="status-item">
          <span className="status-dot connected"></span>
          Redis Cloud
        </div>
        <div className="status-item">
          <span className="status-dot connected"></span>
          Llama 3.3 (Reasoning)
        </div>
      </div>
    </aside>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>
        <div className="app-layout">
          <Sidebar />
          <main className="main-content">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}