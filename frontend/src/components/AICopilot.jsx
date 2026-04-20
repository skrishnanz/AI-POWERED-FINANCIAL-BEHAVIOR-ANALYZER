import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';

const QUICK_QUESTIONS = [
  "How's my savings ratio?",
  "How much should I invest?",
  "How's my emergency fund?",
  "Any tax saving tips?",
  "How to reduce expenses?",
  "What's a good SIP amount?",
];

const AICopilot = () => {
  const [open,    setOpen]    = useState(false);
  const [messages,setMessages]= useState([
    { from: 'ai', text: "👋 Hi! I'm your AI Financial Advisor.\n\nAsk me anything about savings, investments, loans, tax, or budgeting — I'll always give you a useful answer!" }
  ]);
  const [input,   setInput]   = useState('');
  const [loading, setLoading] = useState(false);
  const [online,  setOnline]  = useState(true);
  const bottomRef = useRef(null);
  const userId    = localStorage.getItem('userId');

  useEffect(() => {
    if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async (presetText) => {
    const textMsg = typeof presetText === 'string' ? presetText : input;
    if (!textMsg || !textMsg.trim() || loading) return;
    if (messages.length > 30) return;

    setLoading(true);
    setInput('');
    setMessages(prev => [...prev, { from: "user", text: textMsg.trim() }]);

    // Show typing indicator
    const typingId = Date.now();
    setMessages(prev => [...prev, { from: 'ai', text: '💭 Thinking...', isThinking: true, _id: typingId }]);

    try {
      const res = await api.post("/ai/chat", {
        userId: userId || "user1",
        message: textMsg.trim()
      });

      // Remove typing indicator and add real reply
      const reply = res.data?.reply || res.data?.response || '';
      setMessages(prev => {
        const filtered = prev.filter(m => m._id !== typingId);
        if (reply) {
          setOnline(true);
          return [...filtered, { from: "ai", text: reply }];
        } else {
          return [...filtered, { from: "ai", text: "I couldn't generate a response. Try asking differently!", isLocal: true }];
        }
      });

    } catch (err) {
      console.error(err);
      setOnline(false);
      setMessages(prev => {
        const filtered = prev.filter(m => m._id !== typingId);
        return [...filtered, {
          from: "ai",
          text: "💡 Quick tip: Save 20% of income, keep EMI below 40%, and maintain a 6-month emergency fund. The AI is temporarily busy — try again in a moment!",
          isLocal: true
        }];
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKey = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } };

  return (
    <>
      {/* ── Floating Bubble ── */}
      <button
        onClick={() => setOpen(v => !v)}
        title="AI Financial Copilot"
        style={{
          position: 'fixed', bottom: '24px', right: '24px',
          width: '58px', height: '58px', borderRadius: '50%',
          background: 'linear-gradient(135deg, #4f46e5, #8b5cf6)',
          border: 'none', cursor: 'pointer', zIndex: 10000,
          boxShadow: '0 8px 28px rgba(79,70,229,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.5rem', transition: 'transform 0.2s, box-shadow 0.2s',
          transform: open ? 'scale(1.1) rotate(5deg)' : 'scale(1)',
        }}
      >
        {open ? '✕' : '🤖'}
      </button>

      {/* Notification dot when closed */}
      {!open && (
        <div style={{
          position: 'fixed', bottom: '68px', right: '20px',
          width: '12px', height: '12px', borderRadius: '50%',
          background: online ? '#10b981' : '#f59e0b',
          border: '2px solid white', zIndex: 10001,
          boxShadow: `0 0 6px ${online ? '#10b981' : '#f59e0b'}`,
        }} />
      )}

      {/* ── Chat Drawer ── */}
      {open && (
        <div style={{
          position: 'fixed', bottom: '94px', right: '24px',
          width: '390px', maxHeight: '540px',
          background: '#ffffff', borderRadius: '20px',
          boxShadow: '0 24px 70px rgba(0,0,0,0.18)',
          display: 'flex', flexDirection: 'column',
          zIndex: 9999, overflow: 'hidden',
          border: '1px solid rgba(79,70,229,0.12)',
          animation: 'fadeInUp 0.25s ease',
        }}>

          {/* Header */}
          <div style={{
            background: 'linear-gradient(135deg, #1e1b4b, #312e81)',
            padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '12px',
          }}>
            <div style={{
              width: '38px', height: '38px', borderRadius: '50%',
              background: 'rgba(255,255,255,0.12)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem',
            }}>🤖</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: '#fff', fontWeight: '700', fontSize: '0.95rem' }}>AI Financial Advisor</div>
              <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.72rem' }}>
                {loading ? '⌛ Processing...' : online ? '● Always available' : '● Local mode (offline)'}
              </div>
            </div>
            <div style={{
              width: '9px', height: '9px', borderRadius: '50%',
              background: loading ? '#f59e0b' : online ? '#10b981' : '#ef4444',
              boxShadow: `0 0 7px ${loading ? '#f59e0b' : online ? '#10b981' : '#ef4444'}`,
            }} />
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {messages.map((msg, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: msg.from === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  maxWidth: '88%', padding: '0.65rem 0.95rem',
                  borderRadius: msg.from === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  background: msg.from === 'user'
                    ? 'linear-gradient(135deg, #4f46e5, #6366f1)'
                    : msg.isLocal ? '#f0fdf4'
                    : msg.isThinking ? '#f3f4f6'
                    : '#f3f4f6',
                  color: msg.from === 'user' ? '#fff' : '#1a1a2e',
                  fontSize: '0.84rem', lineHeight: '1.55', whiteSpace: 'pre-line',
                  border: msg.isLocal ? '1px solid #bbf7d0' : 'none',
                  fontStyle: msg.isThinking ? 'italic' : 'normal',
                  opacity: msg.isThinking ? 0.7 : 1,
                }}>
                  {msg.isLocal && (
                    <div style={{ fontSize: '0.7rem', color: '#059669', fontWeight: '700', marginBottom: '4px' }}>
                      ℹ️ Smart Financial Tips
                    </div>
                  )}
                  {msg.text}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Quick Questions */}
          <div style={{ padding: '0.5rem 0.75rem', borderTop: '1px solid #f0f0f0', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {QUICK_QUESTIONS.slice(0, 3).map(q => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                disabled={loading}
                style={{
                  padding: '4px 10px', borderRadius: '50px', fontSize: '0.69rem',
                  border: '1.5px solid #e0e7ff', background: '#f0f2ff',
                  color: 'var(--primary)', cursor: loading ? 'not-allowed' : 'pointer',
                  fontFamily: 'Inter, sans-serif', fontWeight: '600',
                  transition: 'all 0.15s', whiteSpace: 'nowrap',
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <div style={{ padding: '0.75rem 1rem', borderTop: '1px solid #f0f0f0', display: 'flex', gap: '8px' }}>
            <input
              style={{
                flex: 1, padding: '0.6rem 0.95rem', borderRadius: '50px',
                border: '1.5px solid #e0e7ff', fontSize: '0.85rem',
                fontFamily: 'Inter, sans-serif', outline: 'none',
                background: '#f8f9ff', transition: 'border-color 0.2s',
              }}
              placeholder="Ask anything about your finances…"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              disabled={loading}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || loading}
              style={{
                width: '40px', height: '40px', borderRadius: '50%',
                background: input.trim() && !loading
                  ? 'linear-gradient(135deg, #4f46e5, #6366f1)'
                  : '#e0e7ff',
                border: 'none',
                color: input.trim() && !loading ? '#fff' : '#94a3b8', fontSize: '1.1rem',
                cursor: input.trim() && !loading ? 'pointer' : 'not-allowed',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, transition: 'all 0.2s',
              }}
            >
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AICopilot;
