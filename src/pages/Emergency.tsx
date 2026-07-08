import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, Flame, ShieldAlert, HeartPulse, 
  Utensils, Compass, Building2, Volume2, Info, Landmark, HelpCircle, Save 
} from 'lucide-react';
import { useGemma } from '../context/GemmaContext';
import { dbService, STATIC_EMERGENCY_DATA } from '../services/db';
import { generateEmergencyPhrase } from '../services/gemma';

const EMERGENCY_SERVICES = [
  { name: 'France (Europe)', general: '112', medical: '15', police: '17', fire: '18' },
  { name: 'United States', general: '911', medical: '911', police: '911', fire: '911' },
  { name: 'United Kingdom', general: '999', medical: '999', police: '999', fire: '999' }
];

export const Emergency: React.FC = () => {
  const { isOnline } = useGemma();
  
  // Selection
  const [targetLang, setTargetLang] = useState('French');
  const [customEmergency, setCustomEmergency] = useState('');
  
  // Output states
  const [loading, setLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  
  const [phrase, setPhrase] = useState('');
  const [translation, setTranslation] = useState('');
  const [pronunciation, setPronunciation] = useState('');
  const [instructions, setInstructions] = useState<string[]>([]);

  // Emergency Contacts
  const [iceName, setIceName] = useState('');
  const [icePhone, setIcePhone] = useState('');
  const [savedIce, setSavedIce] = useState<{ name: string, phone: string } | null>(null);

  // Loading timer & manual cancel
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  useEffect(() => {
    let interval: any;
    if (loading) {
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
  }, [loading]);

  const handleCancel = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    const loadIce = async () => {
      try {
        const stored = await dbService.getSetting('ice_contact');
        if (stored) {
          setSavedIce(stored);
          setIceName(stored.name);
          setIcePhone(stored.phone);
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadIce();
  }, []);

  const handleSaveIce = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!iceName.trim() || !icePhone.trim()) return;
    const contact = { name: iceName, phone: icePhone };
    await dbService.saveSetting('ice_contact', contact);
    setSavedIce(contact);
  };

  const handleEmergencySelect = async (category: string) => {
    if (loading) return;
    setActiveCategory(category);
    setLoading(true);
    setPhrase('');
    setTranslation('');
    setPronunciation('');
    setInstructions([]);

    // 1. Check Offline Fallback Dictionary (Immediate response in offline situations)
    if (STATIC_EMERGENCY_DATA[targetLang]?.[category]) {
      const data = STATIC_EMERGENCY_DATA[targetLang][category];
      setPhrase(data.phrase);
      setTranslation(data.translation);
      setPronunciation(data.pronunciation);
      setInstructions(data.instructions);
      setLoading(false);
      return;
    }

    // 2. Query Gemma local server if online
    const controller = new AbortController();
    setAbortController(controller);

    try {
      if (isOnline) {
        const res = await generateEmergencyPhrase(category, targetLang, controller.signal);
        setPhrase(res.phrase);
        setTranslation(res.translation);
        setPronunciation(res.pronunciation);
        setInstructions(res.instructions);
      } else {
        // Generic offline display for unhandled language pairs
        setPhrase(`Emergency: Requesting ${category} help.`);
        setTranslation(`[Offline Fallback] Help! (${category})`);
        setPronunciation("N/A");
        setInstructions([
          "Find nearby public safety workers",
          "Attempt to connect to llama-server.exe for custom AI emergency translations",
          "Dial local general emergency numbers"
        ]);
      }
    } catch (e: any) {
      console.error(e);
      setTranslation(e.message || "Emergency Help Needed!");
      setPronunciation("N/A");
    } finally {
      setAbortController(null);
      setLoading(false);
    }
  };

  const handleCustomEmergencySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customEmergency.trim() || loading) return;

    setLoading(true);
    setActiveCategory('custom');
    setPhrase(customEmergency);
    setTranslation('');
    setPronunciation('');
    setInstructions([]);

    const controller = new AbortController();
    setAbortController(controller);

    try {
      if (isOnline) {
        const res = await generateEmergencyPhrase(customEmergency, targetLang, controller.signal);
        setTranslation(res.translation);
        setPronunciation(res.pronunciation);
        setInstructions(res.instructions);
      } else {
        setTranslation(`[Offline Fallback] Help: ${customEmergency}`);
        setPronunciation("N/A");
        setInstructions([
          "Gemma is offline. Search predefined emergency tabs.",
          "Check pre-downloaded phrasebooks under the 'More' menu."
        ]);
      }
    } catch (err: any) {
      console.error(err);
      setTranslation(err.message || "Emergency Help Needed!");
    } finally {
      setAbortController(null);
      setLoading(false);
    }
  };

  const handleSpeak = (text: string, lang: string) => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const utterance = new SpeechSynthesisUtterance(text);
    const langMap: Record<string, string> = {
      French: 'fr-FR', Spanish: 'es-ES'
    };
    if (langMap[lang]) {
      utterance.lang = langMap[lang];
    }
    synth.speak(utterance);
  };

  const categories = [
    { id: 'hospital', label: 'Hospital', icon: <HeartPulse className="w-6 h-6 text-red-500" />, color: 'border-red-500/30 bg-red-950/20' },
    { id: 'police', label: 'Police', icon: <ShieldAlert className="w-6 h-6 text-blue-500" />, color: 'border-blue-500/30 bg-blue-950/20' },
    { id: 'fire', label: 'Fire', icon: <Flame className="w-6 h-6 text-amber-500" />, color: 'border-amber-500/30 bg-amber-950/20' },
    { id: 'food', label: 'Food', icon: <Utensils className="w-6 h-6 text-emerald-500" />, color: 'border-emerald-500/30 bg-emerald-950/20' },
    { id: 'transport', label: 'Transport', icon: <Compass className="w-6 h-6 text-sky-500" />, color: 'border-sky-500/30 bg-sky-950/20' },
    { id: 'embassy', label: 'Embassy', icon: <Landmark className="w-6 h-6 text-purple-500" />, color: 'border-purple-500/30 bg-purple-950/20' },
    { id: 'help', label: 'Help', icon: <AlertTriangle className="w-6 h-6 text-yellow-500 animate-pulse" />, color: 'border-yellow-500/30 bg-yellow-950/20' }
  ];

  return (
    <div className="space-y-4 pb-6">
      {/* High Contrast Banner */}
      <div className="bg-red-600 border border-red-500 text-white rounded-3xl p-5 glow-danger space-y-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-6 h-6 animate-pulse" />
          <h1 className="text-xl font-black uppercase tracking-wider">Emergency Mode</h1>
        </div>
        <p className="text-xs text-red-100 font-medium">
          Fast offline safety phrase generation. Select language and tap a quick target.
        </p>

        {/* Quick Language Toggle */}
        <div className="pt-3 border-t border-red-500/40 flex items-center justify-between text-xs">
          <span>Target Language:</span>
          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            disabled={loading}
            className="bg-red-800 border border-red-700 rounded-lg py-1 px-2.5 font-bold focus:outline-none cursor-pointer disabled:opacity-50"
          >
            <option value="French">French (Paris Demo)</option>
            <option value="Spanish">Spanish</option>
            <option value="Swahili">Swahili</option>
            <option value="German">German</option>
          </select>
        </div>
      </div>

      {/* Quick Action Large Buttons */}
      <div className="grid grid-cols-2 gap-3">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => handleEmergencySelect(cat.id)}
            disabled={loading}
            className={`w-full p-4 border rounded-2xl flex flex-col items-center gap-2 text-center transition-all cursor-pointer ${cat.color} ${activeCategory === cat.id ? 'ring-2 ring-red-500 scale-98 shadow-inner' : 'hover:scale-102 hover:shadow-md'} disabled:opacity-50`}
          >
            <div className="p-3 bg-slate-900/60 rounded-full border border-slate-800">{cat.icon}</div>
            <span className="font-bold text-xs text-slate-200">{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Custom query Form */}
      <form onSubmit={handleCustomEmergencySubmit} className="rounded-2xl p-4 glass-panel space-y-2.5">
        <label className="text-[10px] text-slate-500 font-bold uppercase block">Describe Emergency Situation</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={customEmergency}
            onChange={(e) => setCustomEmergency(e.target.value)}
            disabled={loading}
            placeholder="e.g. I lost my passport / Where is the pharmacy?"
            className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-red-500 disabled:opacity-50"
            required
          />
          <button
            type="submit"
            disabled={loading || !customEmergency.trim()}
            className="px-4 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
          >
            Translate
          </button>
        </div>
      </form>

      {/* Output Panel */}
      {loading && (
        <div className="py-12 glass-panel rounded-2xl flex flex-col items-center justify-center gap-3 text-center border-red-500/20 bg-slate-900/40">
          <div className="w-8 h-8 border-4 border-red-500/20 border-t-red-500 rounded-full animate-spin"></div>
          <div className="space-y-1">
            <p className="font-bold text-slate-200 text-xs">Gemma is generating a response locally…</p>
            <p className="text-[10px] text-slate-400">{elapsedSeconds} seconds elapsed.</p>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="px-4 py-1.5 bg-slate-900 border border-slate-800 hover:text-red-400 text-slate-400 rounded-xl text-xs font-extrabold cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {phrase && !loading && (
        <div className="rounded-2xl p-5 glass-panel border-red-500/20 bg-slate-900/40 glow-danger space-y-4">
          <div className="flex justify-between items-start border-b border-slate-850 pb-2">
            <div>
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Query English</span>
              <p className="text-xs font-semibold text-slate-300 mt-0.5">"{phrase}"</p>
            </div>
            <button
              onClick={() => handleSpeak(translation, targetLang)}
              disabled={!translation}
              className="p-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-xl text-red-400 cursor-pointer"
              title="Speak emergency translation"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>

          <div>
            <span className="text-[9px] font-bold text-red-400 uppercase tracking-widest block">{targetLang} Translation</span>
            <p className="text-lg font-black text-red-500 mt-1">{translation}</p>
          </div>

          {pronunciation && pronunciation !== 'N/A' && (
            <div>
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Speak Phonetically</span>
              <p className="text-xs font-bold text-slate-200 mt-0.5 font-mono bg-slate-950/40 border border-slate-900 p-2.5 rounded-xl italic">
                "{pronunciation}"
              </p>
            </div>
          )}

          {instructions.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-850">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Critical Survival Steps</span>
              <ul className="space-y-1.5 text-xs text-slate-400">
                {instructions.map((inst, idx) => (
                  <li key={idx} className="flex gap-2 items-start font-medium">
                    <span className="w-4 h-4 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-extrabold flex items-center justify-center flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{inst}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Global Directories / Local ICE Contacts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Local Emergency Phone Numbers */}
        <div className="rounded-2xl p-4 glass-card space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2 text-xs font-bold text-slate-300">
            <Building2 className="w-4.5 h-4.5 text-blue-400" />
            <h3>Local Emergency Phone Directory</h3>
          </div>
          <div className="space-y-2.5 text-xs">
            {EMERGENCY_SERVICES.map((srv, idx) => (
              <div key={idx} className="p-2.5 bg-slate-900/40 border border-slate-800 rounded-xl">
                <p className="font-extrabold text-slate-200 mb-1">{srv.name}</p>
                <div className="grid grid-cols-3 gap-2 text-[10px] font-mono text-slate-400 font-bold text-center">
                  <div className="bg-slate-950/40 p-1.5 rounded border border-slate-850">
                    <span className="block text-[8px] text-slate-500">General</span>
                    <span className="text-blue-400">{srv.general}</span>
                  </div>
                  <div className="bg-slate-950/40 p-1.5 rounded border border-slate-850">
                    <span className="block text-[8px] text-slate-500">Ambulance</span>
                    <span className="text-red-400">{srv.medical}</span>
                  </div>
                  <div className="bg-slate-950/40 p-1.5 rounded border border-slate-850">
                    <span className="block text-[8px] text-slate-500">Fire</span>
                    <span className="text-amber-400">{srv.fire}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ICE Contacts Notebook */}
        <div className="rounded-2xl p-4 glass-card space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2 text-xs font-bold text-slate-300">
            <Save className="w-4.5 h-4.5 text-emerald-400" />
            <h3>In Case of Emergency (ICE) Contact</h3>
          </div>
          {savedIce ? (
            <div className="p-3 bg-slate-900/40 border border-slate-800 rounded-xl text-xs space-y-1.5 relative">
              <div>
                <span className="text-[9px] text-slate-500 font-bold uppercase block">Contact Name</span>
                <span className="font-extrabold text-slate-200">{savedIce.name}</span>
              </div>
              <div>
                <span className="text-[9px] text-slate-500 font-bold uppercase block">Phone Number</span>
                <span className="font-mono font-bold text-emerald-400">{savedIce.phone}</span>
              </div>
              <button
                onClick={() => setSavedIce(null)}
                className="absolute top-2 right-2 text-[10px] font-bold text-slate-500 hover:text-slate-300 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded cursor-pointer"
              >
                Edit
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveIce} className="space-y-2 text-xs">
              <div className="space-y-1">
                <label className="text-[9px] text-slate-500 font-bold uppercase">Name</label>
                <input
                  type="text"
                  value={iceName}
                  onChange={(e) => setIceName(e.target.value)}
                  placeholder="e.g. Mother / Spouse"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] text-slate-500 font-bold uppercase">Phone Number</label>
                <input
                  type="text"
                  value={icePhone}
                  onChange={(e) => setIcePhone(e.target.value)}
                  placeholder="e.g. +1 555-0199"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 shadow cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save ICE Contact
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
export default Emergency;
