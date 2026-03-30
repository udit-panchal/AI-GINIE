'use client';
import * as React from 'react';

interface DocMetadata {
  loc?: { pageNumber?: number };
  source?: string;
  pdf?: {
    info?: { Title?: string; Author?: string };
    totalPages?: number;
  };
}

interface Doc {
  pageContent?: string;
  metadata?: DocMetadata;
  id?: string;
}

interface IMessage {
  role: 'assistant' | 'user';
  content?: string;
  documents?: Doc[];
}

const getFileName = (source?: string) => {
  if (!source) return 'Unknown file';
  return source.split(/[\\/]/).pop() ?? source;
};

const SourceCard: React.FC<{ doc: Doc; index: number }> = ({ doc, index }) => {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <div
      style={{
        background: '#1c1917',
        border: '1px solid #292524',
        borderLeft: '3px solid #f97316',
        borderRadius: 10,
        overflow: 'hidden',
        transition: 'all 0.2s',
      }}
    >
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          padding: '9px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          cursor: 'pointer',
          userSelect: 'none',
        }}
      >
        <span style={{ fontSize: 13 }}>📄</span>
        <span style={{
          fontSize: 12, fontWeight: 600, color: '#d6d3d1',
          flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {getFileName(doc.metadata?.source)}
        </span>
        {doc.metadata?.loc?.pageNumber && (
          <span style={{
            fontSize: 10, background: '#292524', color: '#78716c',
            padding: '2px 8px', borderRadius: 20, flexShrink: 0,
          }}>
            pg. {doc.metadata.loc.pageNumber}
          </span>
        )}
        <span style={{ fontSize: 11, color: '#57534e', flexShrink: 0 }}>
          {expanded ? '▲' : '▼'}
        </span>
      </div>

      {expanded && doc.pageContent && (
        <div style={{
          padding: '0 12px 10px 12px',
          borderTop: '1px solid #292524',
          paddingTop: 8,
        }}>
          <p style={{
            fontSize: 11.5, color: '#78716c', lineHeight: 1.65, margin: 0,
          }}>
            {doc.pageContent.replace(/\s+/g, ' ').trim()}
          </p>
        </div>
      )}
    </div>
  );
};

const ChatComponent: React.FC = () => {
  const [message, setMessage] = React.useState('');
  const [messages, setMessages] = React.useState<IMessage[]>([]);
  const [loading, setLoading] = React.useState(false);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async () => {
    const trimmed = message.trim();
    if (!trimmed || loading) return;
    setMessage('');
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:8000/chat?message=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      setMessages((prev) => [...prev, {
        role: 'assistant',
        content: data?.message,
        documents: data?.docs,
      }]);
    } catch {
      setMessages((prev) => [...prev, {
        role: 'assistant',
        content: '❌ Something went wrong. Check that your server is running and try again.',
      }]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestions = [
    'Summarize this document',
    'What are the key points?',
    'Give me a brief overview',
  ];

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      background: '#0c0a09',
      fontFamily: "'Geist', 'DM Sans', 'Segoe UI', sans-serif",
      color: '#e7e5e4',
      position: 'relative',
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid #1c1917',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
        background: '#0c0a09',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: '#22c55e',
            boxShadow: '0 0 6px #22c55e',
          }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: '#a8a29e' }}>
            Chat with your document
          </span>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            style={{
              fontSize: 12, color: '#57534e', background: 'none',
              border: '1px solid #292524', borderRadius: 8,
              padding: '4px 10px', cursor: 'pointer',
            }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Messages Area */}
      <div style={{
        flex: 1, overflowY: 'auto',
        padding: '24px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
      }}>

        {/* Empty State */}
        {messages.length === 0 && (
          <div style={{
            flex: 1, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            gap: 24, paddingBottom: 60,
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 44, marginBottom: 12 }}>🔍</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#e7e5e4', marginBottom: 6 }}>
                Ask anything about your PDF
              </div>
              <div style={{ fontSize: 13, color: '#78716c' }}>
                Upload a document on the left, then start a conversation
              </div>
            </div>

            {/* Suggestion chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => { setMessage(s); inputRef.current?.focus(); }}
                  style={{
                    fontSize: 12, color: '#a8a29e',
                    background: '#1c1917',
                    border: '1px solid #292524',
                    borderRadius: 20, padding: '7px 14px',
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    (e.target as HTMLElement).style.borderColor = '#f97316';
                    (e.target as HTMLElement).style.color = '#f97316';
                  }}
                  onMouseLeave={(e) => {
                    (e.target as HTMLElement).style.borderColor = '#292524';
                    (e.target as HTMLElement).style.color = '#a8a29e';
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Message list */}
        {messages.map((msg, i) => (
          <div key={i} style={{
            display: 'flex',
            flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
            gap: 10,
            alignItems: 'flex-start',
            maxWidth: '100%',
          }}>
            {/* Avatar */}
            <div style={{
              width: 30, height: 30, borderRadius: 8, flexShrink: 0,
              background: msg.role === 'user'
                ? 'linear-gradient(135deg, #f97316, #ea580c)'
                : '#1c1917',
              border: msg.role === 'assistant' ? '1px solid #292524' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, marginTop: 2,
            }}>
              {msg.role === 'user' ? '👤' : '🤖'}
            </div>

            <div style={{
              display: 'flex', flexDirection: 'column', gap: 8,
              maxWidth: msg.role === 'user' ? '72%' : '85%',
              alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
            }}>
              {/* Bubble */}
              <div style={{
                background: msg.role === 'user'
                  ? 'linear-gradient(135deg, #f97316, #ea580c)'
                  : '#1c1917',
                border: msg.role === 'assistant' ? '1px solid #292524' : 'none',
                borderRadius: msg.role === 'user'
                  ? '16px 16px 4px 16px'
                  : '4px 16px 16px 16px',
                padding: '12px 16px',
                fontSize: 13.5,
                lineHeight: 1.75,
                color: msg.role === 'user' ? '#fff' : '#d6d3d1',
                boxShadow: msg.role === 'user'
                  ? '0 4px 16px rgba(249,115,22,0.25)'
                  : 'none',
                whiteSpace: 'pre-wrap',
              }}>
                {msg.content}
              </div>

              {/* Sources */}
              {msg.documents && msg.documents.length > 0 && (
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{
                    fontSize: 10.5, fontWeight: 700, color: '#57534e',
                    textTransform: 'uppercase', letterSpacing: '0.09em',
                    paddingLeft: 2,
                  }}>
                    📎 {msg.documents.length} source{msg.documents.length > 1 ? 's' : ''}
                  </div>
                  {msg.documents.map((doc, di) => (
                    <SourceCard key={doc.id ?? di} doc={doc} index={di} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <div style={{
              width: 30, height: 30, borderRadius: 8,
              background: '#1c1917', border: '1px solid #292524',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, flexShrink: 0,
            }}>
              🤖
            </div>
            <div style={{
              background: '#1c1917', border: '1px solid #292524',
              borderRadius: '4px 16px 16px 16px',
              padding: '14px 18px',
              display: 'flex', gap: 5, alignItems: 'center',
            }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{
                  width: 6, height: 6, borderRadius: '50%',
                  background: '#f97316',
                  animation: 'typingBounce 1.2s infinite ease-in-out',
                  animationDelay: `${i * 0.18}s`,
                }} />
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: '12px 16px 16px',
        borderTop: '1px solid #1c1917',
        background: '#0c0a09',
        flexShrink: 0,
      }}>
        <div style={{
          display: 'flex', gap: 8, alignItems: 'center',
          background: '#1c1917',
          border: '1px solid #292524',
          borderRadius: 14,
          padding: '6px 6px 6px 16px',
          transition: 'border-color 0.2s',
        }}
          onFocus={() => {}}
        >
          <input
            ref={inputRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
            placeholder="Ask a question about your PDF..."
            style={{
              flex: 1, background: 'transparent',
              border: 'none', outline: 'none',
              color: '#e7e5e4', fontSize: 13.5,
              lineHeight: 1.5,
            }}
          />
          <button
            onClick={handleSend}
            disabled={!message.trim() || loading}
            style={{
              width: 36, height: 36, borderRadius: 10, flexShrink: 0,
              background: message.trim() && !loading
                ? 'linear-gradient(135deg, #f97316, #ea580c)'
                : '#292524',
              color: message.trim() && !loading ? '#fff' : '#57534e',
              border: 'none', cursor: message.trim() && !loading ? 'pointer' : 'not-allowed',
              fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.2s',
              boxShadow: message.trim() && !loading ? '0 2px 10px rgba(249,115,22,0.3)' : 'none',
            }}
          >
            ↑
          </button>
        </div>
        <div style={{
          textAlign: 'center', marginTop: 7,
          fontSize: 10.5, color: '#292524',
        }}>
          Press Enter to send · Sources shown below each reply
        </div>
      </div>

      <style>{`
        @keyframes typingBounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.35; }
          30% { transform: translateY(-5px); opacity: 1; }
        }
        *{box-sizing:border-box;}
        ::-webkit-scrollbar{width:5px;}
        ::-webkit-scrollbar-track{background:transparent;}
        ::-webkit-scrollbar-thumb{background:#292524;border-radius:4px;}
      `}</style>
    </div>
  );
};

export default ChatComponent;
