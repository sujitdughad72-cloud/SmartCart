import { useEffect, useRef, useState } from 'react';
import {
  Check, Clipboard, MessageCircle, Minus, Plus, Send, Sparkles, Trash2, X,
} from 'lucide-react';
import { sendAiMessage } from '../services/aiService';
import { errorMessage } from '../utils/format';
import { useAuth } from '../context/AuthContext';

const STORAGE_KEY = 'kart-ai-assistant';
const SUGGESTED_QUESTIONS = [
  'Suggest a mobile under ₹20,000.',
  'Which laptop is good for programming?',
  'Recommend wireless headphones.',
  'Compare available products.',
  'Which products are in stock?',
];

function createConversationId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return [...bytes].map((byte, index) => {
    const value = byte.toString(16).padStart(2, '0');
    return [4, 6, 8, 10].includes(index) ? `-${value}` : value;
  }).join('');
}

function readConversation(storageKey) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
    if (saved?.conversationId && Array.isArray(saved.messages)) return saved;
  } catch {
    // Start a fresh conversation when session storage is unavailable or malformed.
  }
  return { conversationId: createConversationId(), messages: [] };
}

function InlineMarkdown({ text }) {
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  return text.split(pattern).filter(Boolean).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      try {
        const url = new URL(link[2]);
        if (url.protocol === 'https:' || url.protocol === 'http:') {
          return <a key={index} href={url.href} target="_blank" rel="noreferrer">{link[1]}</a>;
        }
      } catch {
        return <span key={index}>{part}</span>;
      }
    }
    return <span key={index}>{part}</span>;
  });
}

function AssistantMarkdown({ text }) {
  const lines = text.split('\n');
  const blocks = [];
  let codeLines = [];
  let inCode = false;

  lines.forEach((line, index) => {
    if (line.trim().startsWith('```')) {
      if (inCode) {
        blocks.push(<pre key={`code-${index}`}><code>{codeLines.join('\n')}</code></pre>);
        codeLines = [];
      }
      inCode = !inCode;
      return;
    }
    if (inCode) {
      codeLines.push(line);
      return;
    }
    if (!line.trim()) return;
    const heading = line.match(/^#{1,3}\s+(.+)$/);
    const listItem = line.match(/^\s*[-*]\s+(.+)$/);
    const orderedItem = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (heading) blocks.push(<p className="assistant-heading" key={index}><InlineMarkdown text={heading[1]} /></p>);
    else if (listItem || orderedItem) {
      blocks.push(<p className="assistant-list-item" key={index}><InlineMarkdown text={listItem?.[1] || orderedItem[1]} /></p>);
    } else blocks.push(<p key={index}><InlineMarkdown text={line} /></p>);
  });

  if (codeLines.length) blocks.push(<pre key="code-final"><code>{codeLines.join('\n')}</code></pre>);
  return <div className="assistant-markdown">{blocks}</div>;
}

export default function ShoppingAssistant() {
  const { user } = useAuth();
  const storageKey = `${STORAGE_KEY}:${user?.username || 'guest'}`;
  const [conversation, setConversation] = useState(() => readConversation(storageKey));
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState('');
  const [copyErrorId, setCopyErrorId] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const requestInFlightRef = useRef(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(conversation));
    } catch {
      // Chat remains usable if the browser blocks session storage.
    }
  }, [conversation, storageKey]);

  useEffect(() => {
    if (open && !minimized) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation.messages, open, minimized, waiting]);

  const startNewChat = () => {
    if (requestInFlightRef.current) return;
    setConversation({ conversationId: createConversationId(), messages: [] });
    setInput('');
    setMinimized(false);
  };

  const sendMessage = async (value = input) => {
    const message = value.trim();
    if (!message || requestInFlightRef.current) return;
    requestInFlightRef.current = true;
    const userMessage = { id: createConversationId(), role: 'user', text: message };
    setConversation((current) => ({ ...current, messages: [...current.messages, userMessage] }));
    setInput('');
    setWaiting(true);

    try {
      const response = await sendAiMessage(message, conversation.conversationId);
      setConversation((current) => ({
        ...current,
        messages: [...current.messages, { id: createConversationId(), role: 'assistant', text: response }],
      }));
    } catch (err) {
      setConversation((current) => ({
        ...current,
        messages: [...current.messages, {
          id: createConversationId(),
          role: 'assistant',
          text: errorMessage(err, 'Could not reach SmartCart AI Assistant. Please try again.'),
          error: true,
        }],
      }));
    } finally {
      requestInFlightRef.current = false;
      setWaiting(false);
      inputRef.current?.focus();
    }
  };

  const copyResponse = async (message) => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopiedMessageId(message.id);
      setCopyErrorId('');
      window.setTimeout(() => setCopiedMessageId(''), 1800);
    } catch {
      setCopyErrorId(message.id);
      setCopiedMessageId('');
    }
  };

  return (
    <div className="shopping-assistant">
      {open && (
        <section className={`assistant-panel card ${minimized ? 'is-minimized' : ''}`} aria-label="SmartCart AI Assistant">
          <header className="assistant-header">
            <div className="assistant-title">
              <span className="assistant-avatar"><Sparkles size={19} /></span>
              <div><strong>SmartCart AI Assistant</strong><span>Shop Smarter with AI</span></div>
            </div>
            <div className="assistant-header-actions">
              <button type="button" className="assistant-icon-btn" onClick={startNewChat} disabled={waiting} aria-label="New chat" title="New chat"><Plus size={18} /></button>
              <button type="button" className="assistant-icon-btn" onClick={startNewChat} disabled={waiting} aria-label="Clear chat" title="Clear chat"><Trash2 size={17} /></button>
              <button type="button" className="assistant-icon-btn" onClick={() => setMinimized((value) => !value)} aria-label={minimized ? 'Expand chat' : 'Minimize chat'} title={minimized ? 'Expand' : 'Minimize'}>
                {minimized ? <Plus size={18} /> : <Minus size={18} />}
              </button>
              <button type="button" className="assistant-icon-btn" onClick={() => setOpen(false)} aria-label="Close chat" title="Close"><X size={18} /></button>
            </div>
          </header>

          {!minimized && (
            <>
              <div className="assistant-messages" aria-live="polite">
                {!conversation.messages.length && (
                  <div className="assistant-welcome">
                    <span className="assistant-welcome-icon"><Sparkles size={22} /></span>
                    <h2>Hi there! What are you shopping for?</h2>
                    <p>Ask me to find products, compare options, or check availability.</p>
                    <div className="assistant-suggestions">
                      {SUGGESTED_QUESTIONS.map((question) => (
                        <button key={question} type="button" disabled={waiting} onClick={() => sendMessage(question)}>{question}</button>
                      ))}
                    </div>
                  </div>
                )}
                {conversation.messages.map((message) => (
                  <article className={`assistant-message ${message.role} ${message.error ? 'has-error' : ''}`} key={message.id}>
                    <div className="assistant-bubble">
                      {message.role === 'assistant' ? <AssistantMarkdown text={message.text} /> : <p>{message.text}</p>}
                    </div>
                    {message.role === 'assistant' && (
                      <div className="assistant-message-tools">
                        <button type="button" onClick={() => copyResponse(message)} aria-label="Copy response">
                          {copiedMessageId === message.id ? <Check size={14} /> : <Clipboard size={14} />}
                          {copiedMessageId === message.id ? 'Copied' : copyErrorId === message.id ? 'Copy failed' : 'Copy'}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
                {waiting && (
                  <div className="assistant-message assistant">
                    <div className="assistant-bubble assistant-typing" role="status" aria-label="SmartCart AI Assistant is typing">
                      <span /><span /><span />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
              <form className="assistant-compose" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Ask SmartCart AI anything..."
                  aria-label="Message SmartCart AI Assistant"
                  rows={1}
                  disabled={waiting}
                />
                <button className="assistant-send" type="submit" disabled={!input.trim() || waiting} aria-label="Send message"><Send size={18} /></button>
              </form>
              <p className="assistant-disclaimer">AI responses may not always be accurate.</p>
            </>
          )}
        </section>
      )}
      <button
        className={`assistant-launcher ${open ? 'is-open' : ''}`}
        type="button"
        onClick={() => { setOpen((value) => !value); setMinimized(false); }}
        aria-label={open ? 'Close SmartCart AI Assistant' : 'Open SmartCart AI Assistant'}
        aria-expanded={open}
      >
        {open ? <X size={23} /> : <><MessageCircle size={22} /><span>Ask SmartCart</span></>}
      </button>
    </div>
  );
}
