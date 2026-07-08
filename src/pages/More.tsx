import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  BookOpen, Globe, MessageSquare, Settings, Play, 
  Search, Volume2, Sparkles, Send, Trash2, ShieldAlert, Check, RefreshCw 
} from 'lucide-react';
import { useGemma } from '../context/GemmaContext';
import { 
  dbService, STATIC_PHRASEBOOK, STATIC_CULTURE_GUIDE, 
  TranslationRecord, ChatSession, ChatMessage 
} from '../services/db';
import { generateCultureGuide, streamChat } from '../services/gemma';

export const More: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isOnline, serverUrl, updateServerUrl, modelName } = useGemma();
  
  // Tab control
  const activeTab = searchParams.get('tab') || 'phrasebook';
  const handleTabChange = (tabId: string) => {
    setSearchParams({ tab: tabId });
  };

  // --- PHRASEBOOK TAB STATE ---
  const [phraseSearch, setPhraseSearch] = useState('');
  const [phraseCategory, setPhraseCategory] = useState('Greetings');

  // --- CULTURAL GUIDE STATE ---
  const [cultureCountry, setCultureCountry] = useState('France');
  const [cultureLoading, setCultureLoading] = useState(false);
  const [cultureData, setCultureData] = useState<{
    greetings: string, customs: string, tipping: string, gestures: string, taboos: string
  } | null>(null);
  const [cultureElapsedSeconds, setCultureElapsedSeconds] = useState(0);
  const [cultureAbortController, setCultureAbortController] = useState<AbortController | null>(null);

  useEffect(() => {
    let interval: any;
    if (cultureLoading) {
      setCultureElapsedSeconds(0);
      interval = setInterval(() => {
        setCultureElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setCultureElapsedSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [cultureLoading]);

  const handleCancelCulture = () => {
    if (cultureAbortController) {
      cultureAbortController.abort();
      setCultureAbortController(null);
    }
    setCultureLoading(false);
  };

  // --- CHAT TAB STATE ---
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatStreaming, setChatStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState('');
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [chatElapsedSeconds, setChatElapsedSeconds] = useState(0);

  useEffect(() => {
    let interval: any;
    if (chatStreaming) {
      setChatElapsedSeconds(0);
      interval = setInterval(() => {
        setChatElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setChatElapsedSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [chatStreaming]);

  const handleCancelChat = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
    }
    setChatStreaming(false);
  };

  // --- SETTINGS STATE ---
  const [inputUrl, setInputUrl] = useState(serverUrl);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [dbStats, setDbStats] = useState({ translations: 0, places: 0, tiles: 0 });

  // --- DEMO MODE STATE ---
  const [demoStep, setDemoStep] = useState(0);

  // Load Initial Chats & Settings Data
  const loadChatSessions = async () => {
    try {
      const sessions = await dbService.getChatSessions();
      setChatSessions(sessions);
      if (sessions.length > 0 && !activeSessionId) {
        setActiveSessionId(sessions[0].id);
        setMessages(sessions[0].messages);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadSettingsStats = async () => {
    try {
      const trans = await dbService.getTranslations();
      const places = await dbService.getPlaces();
      const tiles = await dbService.getMapTileCount();
      setDbStats({ translations: trans.length, places: places.length, tiles });
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (activeTab === 'chat') {
      loadChatSessions();
    } else if (activeTab === 'settings') {
      loadSettingsStats();
    }
  }, [activeTab]);

  // --- PHRASEBOOK LOGIC ---
  const speakText = (text: string) => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const utterance = new SpeechSynthesisUtterance(text);
    // Phrasebook is French
    utterance.lang = 'fr-FR';
    synth.speak(utterance);
  };

  // Filtered Phrasebook List
  const categories = Object.keys(STATIC_PHRASEBOOK);
  const phrasesList = STATIC_PHRASEBOOK[phraseCategory] || [];
  const filteredPhrases = phrasesList.filter(
    (p) => p.phrase.toLowerCase().includes(phraseSearch.toLowerCase()) || 
           p.translation.toLowerCase().includes(phraseSearch.toLowerCase())
  );

  // --- CULTURAL GUIDE LOGIC ---
  const handleGenerateCulture = async () => {
    if (cultureLoading) return;
    setCultureLoading(true);
    setCultureData(null);

    // 1. Offline fallback check
    if (!isOnline && STATIC_CULTURE_GUIDE[cultureCountry]) {
      setCultureData(STATIC_CULTURE_GUIDE[cultureCountry]);
      setCultureLoading(false);
      return;
    }

    const controller = new AbortController();
    setCultureAbortController(controller);

    // 2. Local AI query
    try {
      if (isOnline) {
        const res = await generateCultureGuide(cultureCountry, controller.signal);
        setCultureData(res);
      } else {
        setCultureData({
          greetings: "Offline. Connect local server to generate details.",
          customs: "Spain/France guides are pre-coded for offline review.",
          tipping: "N/A",
          gestures: "N/A",
          taboos: "N/A"
        });
      }
    } catch (e: any) {
      console.error(e);
      setCultureData({
        greetings: e.message || "Failed to generate cultural data from server.",
        customs: e.message === "Local AI server is offline." 
          ? "Local AI server is offline. Please start llama-server.exe."
          : e.message === "Gemma model is not loaded."
            ? "Gemma model is not loaded on the local server."
            : "Verify local llama-server configuration.",
        tipping: "N/A",
        gestures: "N/A",
        taboos: "N/A"
      });
    } finally {
      setCultureAbortController(null);
      setCultureLoading(false);
    }
  };

  // --- CHAT LOGIC ---
  const handleNewChat = () => {
    if (chatStreaming) return;
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: `Conversation ${chatSessions.length + 1}`,
      messages: [],
      timestamp: Date.now()
    };
    dbService.saveChatSession(newSession);
    setChatSessions([newSession, ...chatSessions]);
    setActiveSessionId(newSession.id);
    setMessages([]);
  };

  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatStreaming || !activeSessionId) return;

    const userMsg: ChatMessage = {
      role: 'user',
      content: chatInput,
      timestamp: Date.now()
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setChatInput('');
    setChatStreaming(true);
    setStreamedText('');

    // Save user message immediately
    const session = chatSessions.find((s) => s.id === activeSessionId);
    if (session) {
      session.messages = updatedMessages;
      await dbService.saveChatSession(session);
    }

    const controller = new AbortController();
    setAbortController(controller);

    try {
      if (isOnline) {
        await streamChat(
          updatedMessages.map(m => ({ role: m.role, content: m.content })),
          (chunk) => {
            setStreamedText(prev => prev + chunk);
          },
          async () => {
            // Done streaming
            setChatStreaming(false);
            setStreamedText((finalText) => {
              const assistantMsg: ChatMessage = {
                role: 'assistant',
                content: finalText,
                timestamp: Date.now()
              };
              const finalMessages = [...updatedMessages, assistantMsg];
              setMessages(finalMessages);
              
              if (session) {
                // Set first message as conversation title
                if (session.messages.length <= 2) {
                  session.title = userMsg.content.slice(0, 20) + '...';
                }
                session.messages = finalMessages;
                dbService.saveChatSession(session);
                loadChatSessions();
              }
              return '';
            });
          },
          (err) => {
            console.log("Chat stream error callback triggered:", err);
            setChatStreaming(false);
            setMessages(prev => [...prev, {
              role: 'assistant',
              content: err?.message || "[Stream Error] Failed to generate response from Gemma. Is llama-server.exe running?",
              timestamp: Date.now()
            }]);
          },
          controller.signal
        );
      } else {
        // Offline Mock Chatbot Response
        setTimeout(() => {
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: "[Offline Mode] PocketWorld assistant is currently offline. Pre-loaded travel checklists, phrasebooks, and dictionaries are still fully functional. Start llama-server.exe on port 8080 to engage in full AI conversations.",
            timestamp: Date.now()
          }]);
          setChatStreaming(false);
        }, 1000);
      }
    } catch (e: any) {
      console.error(e);
      setChatStreaming(false);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: e.message || "Failed to generate response from Gemma.",
        timestamp: Date.now()
      }]);
    } finally {
      setAbortController(null);
    }
  };

  const handleSelectSession = (sessionId: string) => {
    if (chatStreaming) return;
    const session = chatSessions.find((s) => s.id === sessionId);
    if (session) {
      setActiveSessionId(sessionId);
      setMessages(session.messages);
    }
  };

  // --- SETTINGS LOGIC ---
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateServerUrl(inputUrl);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  // --- DEMO SCENARIO LOGIC ---
  const demoScenarioSteps = [
    {
      title: "Step 1: Land in Paris with No Internet",
      narrative: "Tobi, a Nigerian student, just landed at CDG Airport. He needs to check the route to his accommodation but has no cellular data.",
      actionLabel: "Go to Explore Maps",
      action: () => {
        // Redirect to Maps CDG location
        navigate('/maps?lat=49.0097&lng=2.5479');
      }
    },
    {
      title: "Step 2: Buy a Transit Ticket",
      narrative: "Tobi is at the airport ticket desk. The ticket agent only speaks French. Tobi needs to ask how to buy a metro card.",
      actionLabel: "Translate Greeting",
      action: () => {
        navigate('/translate');
      }
    },
    {
      title: "Step 3: Ordering Dinner & Food Allergies",
      narrative: "Tobi reaches the hotel and heads to a bistro. He has a peanut allergy and needs to query about ingredients.",
      actionLabel: "Browse Food Phrasebook",
      action: () => {
        setSearchParams({ tab: 'phrasebook' });
        setPhraseCategory('Food');
      }
    },
    {
      title: "Step 4: Emergency - Feeling Unwell",
      narrative: "Tobi wakes up feeling ill. He needs a doctor immediately and must find the hospital translation.",
      actionLabel: "Trigger Emergency Mode",
      action: () => {
        navigate('/emergency');
      }
    }
  ];

  return (
    <div className="space-y-4">
      {/* Sub navigation bar */}
      <div className="flex gap-2 border-b border-slate-850 overflow-x-auto py-1 scrollbar-none text-xs font-bold text-slate-400">
        <button
          onClick={() => handleTabChange('phrasebook')}
          className={`py-2 px-3 rounded-lg flex-shrink-0 cursor-pointer ${activeTab === 'phrasebook' ? 'bg-slate-900 text-blue-400 border border-slate-800' : 'hover:text-slate-200'}`}
        >
          Phrasebook
        </button>
        <button
          onClick={() => handleTabChange('culture')}
          className={`py-2 px-3 rounded-lg flex-shrink-0 cursor-pointer ${activeTab === 'culture' ? 'bg-slate-900 text-blue-400 border border-slate-800' : 'hover:text-slate-200'}`}
        >
          Cultural Guide
        </button>
        <button
          onClick={() => handleTabChange('chat')}
          className={`py-2 px-3 rounded-lg flex-shrink-0 cursor-pointer ${activeTab === 'chat' ? 'bg-slate-900 text-blue-400 border border-slate-800' : 'hover:text-slate-200'}`}
        >
          AI Chat
        </button>
        <button
          onClick={() => handleTabChange('demo')}
          className={`py-2 px-3 rounded-lg flex-shrink-0 cursor-pointer ${activeTab === 'demo' ? 'bg-slate-900 text-blue-400 border border-slate-800' : 'hover:text-slate-200'}`}
        >
          Paris Demo
        </button>
        <button
          onClick={() => handleTabChange('settings')}
          className={`py-2 px-3 rounded-lg flex-shrink-0 cursor-pointer ${activeTab === 'settings' ? 'bg-slate-900 text-blue-400 border border-slate-800' : 'hover:text-slate-200'}`}
        >
          Settings
        </button>
      </div>

      {/* TAB CONTENTS */}

      {activeTab === 'phrasebook' && (
        /* PHRASEBOOK TAB */
        <div className="space-y-4">
          <div className="flex items-center gap-2 p-3 rounded-2xl glass-card text-xs">
            <Search className="w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={phraseSearch}
              onChange={(e) => setPhraseSearch(e.target.value)}
              placeholder="Search survival phrases..."
              className="flex-1 bg-transparent text-slate-200 focus:outline-none"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none text-[11px] font-bold">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setPhraseCategory(cat)}
                className={`py-1.5 px-3 rounded-full border cursor-pointer ${phraseCategory === cat ? 'bg-amber-500/10 text-amber-500 border-amber-500/30' : 'bg-slate-900 border-slate-850 text-slate-400'}`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {filteredPhrases.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8 glass-card rounded-2xl">No phrases matching search query.</p>
            ) : (
              filteredPhrases.map((p, idx) => (
                <div key={idx} className="p-3 rounded-2xl glass-card flex justify-between items-center text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase">{p.category}</span>
                    <h4 className="font-bold text-slate-200 mt-0.5">{p.phrase}</h4>
                    <p className="text-amber-500 font-bold mt-1">{p.translation}</p>
                    <p className="text-[10px] italic text-slate-400 font-mono mt-0.5">"{p.pronunciation}"</p>
                  </div>
                  <button
                    onClick={() => speakText(p.translation)}
                    className="p-2 bg-slate-900 rounded-xl text-slate-400 hover:text-slate-200 border border-slate-850 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'culture' && (
        /* CULTURAL GUIDE TAB */
        <div className="space-y-4">
          <div className="rounded-2xl p-4 glass-panel glow-secondary space-y-3">
            <div className="flex items-center gap-2 text-slate-300 font-bold">
              <Globe className="w-5 h-5 text-purple-400" />
              <h2 className="text-sm">Cultural Dossier</h2>
            </div>
            
            <div className="flex gap-2">
              <select
                value={cultureCountry}
                onChange={(e) => setCultureCountry(e.target.value)}
                disabled={cultureLoading}
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none cursor-pointer disabled:opacity-50"
              >
                <option value="France">France</option>
                <option value="Spain">Spain</option>
                <option value="Nigeria">Nigeria</option>
                <option value="Japan">Japan</option>
              </select>
              
              <button
                onClick={handleGenerateCulture}
                disabled={cultureLoading}
                className="px-4 bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Dossier
              </button>
            </div>
          </div>

          {cultureLoading && (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-center border border-purple-500/20 bg-slate-900/40 rounded-2xl p-6">
              <div className="w-8 h-8 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
              <div className="space-y-1">
                <p className="font-bold text-slate-200 text-xs">Gemma is generating a response locally…</p>
                <p className="text-[10px] text-slate-400">{cultureElapsedSeconds} seconds elapsed.</p>
              </div>
              <button
                type="button"
                onClick={handleCancelCulture}
                className="px-4 py-1.5 bg-slate-900 border border-slate-800 hover:text-red-400 text-slate-400 rounded-xl text-xs font-extrabold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          {cultureData && !cultureLoading && (
            <div className="space-y-3">
              <div className="rounded-2xl p-4 glass-card text-xs space-y-3">
                <h3 className="font-extrabold text-slate-200 border-b border-slate-850 pb-2 text-sm">{cultureCountry} Travel Guide</h3>
                
                <div className="space-y-2">
                  <div>
                    <span className="font-bold text-purple-400 uppercase text-[9px] tracking-wider block">Greetings Etiquette</span>
                    <p className="text-slate-300 mt-0.5 leading-relaxed">{cultureData.greetings}</p>
                  </div>
                  <div>
                    <span className="font-bold text-purple-400 uppercase text-[9px] tracking-wider block">Key Customs</span>
                    <p className="text-slate-300 mt-0.5 leading-relaxed">{cultureData.customs}</p>
                  </div>
                  {cultureData.tipping !== 'N/A' && (
                    <div>
                      <span className="font-bold text-purple-400 uppercase text-[9px] tracking-wider block">Tipping Etiquette</span>
                      <p className="text-slate-300 mt-0.5 leading-relaxed">{cultureData.tipping}</p>
                    </div>
                  )}
                  {cultureData.gestures !== 'N/A' && (
                    <div>
                      <span className="font-bold text-purple-400 uppercase text-[9px] tracking-wider block">Social Gestures</span>
                      <p className="text-slate-300 mt-0.5 leading-relaxed">{cultureData.gestures}</p>
                    </div>
                  )}
                  {cultureData.taboos !== 'N/A' && (
                    <div className="p-2.5 bg-red-500/5 border border-red-500/10 rounded-xl">
                      <span className="font-bold text-red-400 uppercase text-[9px] tracking-wider block">Major Taboos</span>
                      <p className="text-slate-300 mt-0.5 leading-relaxed">{cultureData.taboos}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'chat' && (
        /* OFFLINE AI CHAT TAB */
        <div className="flex flex-col gap-3 min-h-[460px]">
          {/* Chat Sessions Sidebar dropdown */}
          <div className="flex items-center justify-between gap-3 text-xs">
            <select
              value={activeSessionId || ''}
              onChange={(e) => handleSelectSession(e.target.value)}
              disabled={chatStreaming}
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl p-2 text-xs text-slate-200 focus:outline-none cursor-pointer disabled:opacity-50"
            >
              {chatSessions.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
              {chatSessions.length === 0 && (
                <option value="">No Active Conversations</option>
              )}
            </select>

            <button
              onClick={handleNewChat}
              disabled={chatStreaming}
              className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl cursor-pointer disabled:opacity-50"
            >
              + New Chat
            </button>
          </div>

          {/* Chat Window */}
          <div className="flex-1 rounded-2xl p-4 glass-panel border-slate-850 flex flex-col justify-between h-[300px] overflow-y-auto space-y-3 bg-slate-950/20">
            <div className="space-y-3 flex-1 overflow-y-auto pr-1">
              {messages.length === 0 && !chatStreaming && (
                <div className="py-20 text-center space-y-2">
                  <MessageSquare className="w-8 h-8 text-slate-600 mx-auto" />
                  <div>
                    <h4 className="font-bold text-slate-300 text-xs">Chat with PocketWorld AI</h4>
                    <p className="text-[10px] text-slate-500 max-w-[200px] mx-auto mt-1">Ask details about grammar, travel advice, or locations.</p>
                  </div>
                </div>
              )}
              
              {messages.map((msg, idx) => (
                <div 
                  key={idx} 
                  className={`flex flex-col max-w-[85%] text-xs p-3 rounded-2xl ${msg.role === 'user' ? 'self-end bg-blue-600 text-white rounded-br-none ml-auto' : 'self-start bg-slate-900/80 text-slate-200 border border-slate-850 rounded-bl-none'}`}
                >
                  <span className="text-[8px] font-bold text-slate-400 block mb-0.5">
                    {msg.role === 'user' ? 'You' : 'PocketWorld Assistant'}
                  </span>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                </div>
              ))}

              {chatStreaming && streamedText && (
                <div className="flex flex-col max-w-[85%] text-xs p-3 rounded-2xl self-start bg-slate-900/80 text-slate-200 border border-slate-850 rounded-bl-none">
                  <span className="text-[8px] font-bold text-slate-400 block mb-0.5">PocketWorld Assistant</span>
                  <p className="leading-relaxed whitespace-pre-wrap">{streamedText}</p>
                </div>
              )}
            </div>

            {/* Loading Indicator with cancel */}
            {chatStreaming && (
              <div className="flex items-center justify-between gap-3 text-xs bg-slate-900/80 border border-slate-850 p-2.5 rounded-xl">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                  <div className="text-left">
                    <p className="font-bold text-slate-200">Gemma is generating a response locally…</p>
                    <p className="text-[10px] text-slate-400">{chatElapsedSeconds} seconds elapsed.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCancelChat}
                  className="px-2.5 py-1 bg-slate-800 hover:text-red-400 border border-slate-700 text-slate-400 rounded-lg font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            {/* Input Form */}
            {activeSessionId && (
              <form onSubmit={handleSendChatMessage} className="flex gap-2 pt-2 border-t border-slate-900">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={chatStreaming ? "Streaming response..." : "Type a message to Gemma..."}
                  disabled={chatStreaming}
                  className="flex-1 bg-slate-900 border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={chatStreaming || !chatInput.trim()}
                  className="p-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-855 disabled:text-slate-600 text-white rounded-xl cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {activeTab === 'demo' && (
        /* PARIS DEMO MODE TAB */
        <div className="space-y-4">
          <div className="rounded-2xl p-5 bg-gradient-to-r from-blue-900/20 to-indigo-950/20 border border-blue-500/20 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-400" />
              <h2 className="text-sm font-black uppercase">Nigerian Student in Paris</h2>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Explore the primary storytelling workflow designed to showcase PocketWorld's offline-first travel modules. Follow Tobi's survival deck below:
            </p>
            <button
              onClick={async () => {
                await dbService.saveSetting('demo_active', true);
              }}
              className="py-2 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 shadow w-full cursor-pointer mt-1"
            >
              <Play className="w-4 h-4 animate-pulse" />
              Launch Guided Simulation Tour
            </button>
          </div>

          {/* Scenario steps interactive carousel */}
          <div className="rounded-2xl p-4 glass-panel border-blue-500/10 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-850 pb-2.5">
              <span className="text-[10px] text-blue-400 font-extrabold uppercase">Demo Dossier Step {demoStep + 1}</span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setDemoStep(prev => Math.max(0, prev - 1))}
                  disabled={demoStep === 0}
                  className="px-2 py-0.5 bg-slate-900 disabled:opacity-30 border border-slate-850 rounded text-[10px] text-slate-300 font-bold"
                >
                  Prev
                </button>
                <button
                  onClick={() => setDemoStep(prev => Math.min(demoScenarioSteps.length - 1, prev + 1))}
                  disabled={demoStep === demoScenarioSteps.length - 1}
                  className="px-2 py-0.5 bg-slate-900 disabled:opacity-30 border border-slate-850 rounded text-[10px] text-slate-300 font-bold"
                >
                  Next
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-200 text-sm">{demoScenarioSteps[demoStep].title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{demoScenarioSteps[demoStep].narrative}</p>
            </div>

            <button
              onClick={demoScenarioSteps[demoStep].action}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow"
            >
              <Play className="w-3.5 h-3.5" />
              {demoScenarioSteps[demoStep].actionLabel}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        /* SETTINGS TAB */
        <div className="space-y-4">
          <form onSubmit={handleSaveSettings} className="rounded-2xl p-4 glass-panel space-y-3">
            <div className="flex items-center gap-2 text-slate-300 font-bold">
              <Settings className="w-5 h-5 text-slate-400" />
              <h2 className="text-sm">Local Server Settings</h2>
            </div>
            
            <div className="space-y-1 text-xs">
              <label className="text-[9px] text-slate-500 font-bold uppercase">llama.cpp Server Host URL</label>
              <input
                type="text"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                placeholder="http://127.0.0.1:8080"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-200 focus:outline-none"
                required
              />
            </div>

            <div className="flex justify-between items-center pt-2">
              <div className="text-[10px] text-slate-500">
                Connection: <span className={isOnline ? "text-emerald-400 font-bold" : "text-amber-400 font-bold"}>
                  {isOnline ? "Active" : "Offline"}
                </span>
              </div>
              
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
              >
                {savedSuccess ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Saved!</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Save Server URL</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Database Info Statistics */}
          <div className="rounded-2xl p-4 glass-card space-y-3 text-xs">
            <h3 className="font-extrabold text-slate-200 border-b border-slate-850 pb-2">IndexedDB System Usage</h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 bg-slate-900/40 border border-slate-850 rounded-xl">
                <span className="block text-[9px] text-slate-500 font-bold">Translations</span>
                <span className="text-sm font-black text-blue-400">{dbStats.translations}</span>
              </div>
              <div className="p-2 bg-slate-900/40 border border-slate-850 rounded-xl">
                <span className="block text-[9px] text-slate-500 font-bold">Bookmarked Places</span>
                <span className="text-sm font-black text-sky-400">{dbStats.places}</span>
              </div>
              <div className="p-2 bg-slate-900/40 border border-slate-850 rounded-xl">
                <span className="block text-[9px] text-slate-500 font-bold">Offline Tiles</span>
                <span className="text-sm font-black text-emerald-400">{dbStats.tiles}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default More;
