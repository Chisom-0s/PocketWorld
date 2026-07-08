import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X, Bot, User, Sparkles, Loader2, MapPin } from 'lucide-react';
import { useGemma } from '../context/GemmaContext';
import { streamChat } from '../services/gemma';
import { buildCampusKnowledgePrompt, findOfflineAnswer } from '../data/campusData';

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

const QUICK_PROMPTS = [
  'How do I get from the main gate to the Faculty of Science?',
  'Where is the Medical Centre?',
  'Where can I buy food on campus?',
  'Where are the ATMs?',
  'How do I get from Onitsha to COOU?',
  'I am lost on campus!',
];

export const CampusAIGuide: React.FC = () => {
  const { isOnline } = useGemma();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    let interval: any;
    if (streaming) {
      setElapsedSeconds(0);
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setElapsedSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [streaming]);

  const handleCancel = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setStreaming(false);
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingText]);

  const handleSend = async (text?: string) => {
    const query = (text || input).trim();
    if (!query || streaming) return;

    const userMsg: ChatMsg = { role: 'user', content: query };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setStreaming(true);
    setStreamingText('');

    if (isOnline) {
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const systemPrompt = buildCampusKnowledgePrompt();
        const chatMessages = [
          { role: 'system', content: systemPrompt },
          ...newMessages.map(m => ({ role: m.role, content: m.content }))
        ];

        let accumulated = '';
        await streamChat(
          chatMessages,
          (chunk) => {
            accumulated += chunk;
            setStreamingText(accumulated);
          },
          () => {
            setMessages(prev => [...prev, { role: 'assistant', content: accumulated }]);
            setStreamingText('');
            setStreaming(false);
          },
          (err) => {
            console.error('Campus AI error:', err);
            const fallback = findOfflineAnswer(query);
            const fallbackMsg = err?.message === "Local AI server is offline."
              ? "Local AI server is offline. Please start llama-server.exe."
              : err?.message === "Gemma model is not loaded."
                ? "Gemma model is not loaded on the local server."
                : "⏱️ Gemma is generating a response locally…\n\n" + (fallback?.answer || "Try asking about specific campus locations.");
            
            setMessages(prev => [...prev, { role: 'assistant', content: fallbackMsg }]);
            setStreamingText('');
            setStreaming(false);
          },
          controller.signal
        );
      } catch (err: any) {
        const fallback = findOfflineAnswer(query);
        const msg = err.message || fallback?.answer || "Connection error. Try asking about campus locations.";
        setMessages(prev => [...prev, { role: 'assistant', content: msg }]);
        setStreamingText('');
        setStreaming(false);
      } finally {
        abortRef.current = null;
      }
    } else {
      // Offline fallback — use static Q&A dictionary
      await new Promise(r => setTimeout(r, 300));
      const fallback = findOfflineAnswer(query);
      const answer = fallback
        ? fallback.answer
        : "I'm currently offline but I can help with common campus questions. Try asking:\n\n• Where is the Library?\n• How do I get to the Faculty of Science?\n• Where can I buy food?\n• Where are the ATMs?\n• Where is the Medical Centre?";
      setMessages(prev => [...prev, { role: 'assistant', content: answer }]);
      setStreaming(false);
    }
  };

  const handleClose = () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-4 z-30 w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-500 text-white shadow-lg shadow-blue-500/30 flex items-center justify-center cursor-pointer hover:scale-105 transition-transform active:scale-95"
        title="Campus AI Guide"
      >
        <div className="relative">
          <Bot className="w-6 h-6" />
          <Sparkles className="w-3 h-3 absolute -top-1 -right-1 text-amber-300 animate-pulse" />
        </div>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/98 backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/80 bg-slate-950/90">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-200">Campus AI Guide</h3>
            <span className={`text-[10px] font-bold ${isOnline ? 'text-emerald-400' : 'text-amber-400'}`}>
              {isOnline ? '● Gemma Connected' : '● Offline Mode (Static Q&A)'}
            </span>
          </div>
        </div>
        <button
          onClick={handleClose}
          className="p-2 hover:bg-slate-900 rounded-xl text-slate-500 hover:text-slate-300 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {/* Welcome message */}
        {messages.length === 0 && (
          <div className="space-y-4">
            <div className="text-center py-6 space-y-3">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600/20 to-emerald-500/20 border border-blue-500/20 flex items-center justify-center">
                <MapPin className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-200">COOU Uli Campus Guide</h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                Ask me anything about the campus — buildings, directions, services, food, or student life. I work even without internet!
              </p>
            </div>

            {/* Quick prompts */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-1">Quick Questions</span>
              <div className="space-y-1.5">
                {QUICK_PROMPTS.map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(prompt)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs text-slate-300 hover:border-blue-500/30 hover:bg-slate-900 transition-all cursor-pointer font-medium"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Chat messages */}
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Bot className="w-3.5 h-3.5 text-white" />
              </div>
            )}
            <div
              className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white rounded-tr-md'
                  : 'bg-slate-900/80 border border-slate-800 text-slate-300 rounded-tl-md'
              }`}
            >
              {msg.content}
            </div>
            {msg.role === 'user' && (
              <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
              </div>
            )}
          </div>
        ))}

        {/* Streaming indicator */}
        {streaming && (
          <div className="flex gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Bot className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-tl-md bg-slate-900/80 border border-slate-800 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
              {streamingText ? (
                <div className="space-y-2">
                  <p>{streamingText}</p>
                  <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-slate-800/60 mt-1">
                    <span className="text-[10px] text-slate-500">{elapsedSeconds}s streaming...</span>
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="px-2 py-0.5 bg-slate-950 hover:text-red-400 border border-slate-850 text-slate-400 rounded text-[9px] font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-slate-400 font-bold">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Gemma is generating a response locally…
                  </span>
                  <p className="text-[10px] text-slate-500">{elapsedSeconds} seconds elapsed.</p>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-2.5 py-1 bg-slate-950 hover:text-red-400 border border-slate-850 text-slate-400 rounded-lg font-bold cursor-pointer text-[10px]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-slate-800/80 bg-slate-950/90">
        <form
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about campus locations..."
            className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500 placeholder:text-slate-600"
            disabled={streaming}
          />
          <button
            type="submit"
            disabled={!input.trim() || streaming}
            className="px-4 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl flex items-center justify-center cursor-pointer transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default CampusAIGuide;
