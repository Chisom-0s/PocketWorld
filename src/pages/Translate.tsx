import React, { useState, useEffect } from 'react';
import { 
  Languages, ArrowUpDown, Volume2, Copy, Star, Sparkles, 
  History, MessageSquare, BookMarked, HelpCircle, WifiOff 
} from 'lucide-react';
import { useGemma } from '../context/GemmaContext';
import { dbService, TranslationRecord, STATIC_PHRASEBOOK } from '../services/db';
import { translateText } from '../services/gemma';

const LANGUAGES = [
  'English', 'French', 'Spanish', 'Arabic', 'Chinese', 
  'German', 'Portuguese', 'Swahili', 'Yoruba', 'Igbo', 'Hausa'
];

export const Translate: React.FC = () => {
  const { isOnline } = useGemma();
  const [sourceLang, setSourceLang] = useState('English');
  const [targetLang, setTargetLang] = useState('French');
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [pronunciation, setPronunciation] = useState('');
  const [literalMeaning, setLiteralMeaning] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'text' | 'conversation'>('text');
  
  // History and Favorites
  const [history, setHistory] = useState<TranslationRecord[]>([]);
  const [copied, setCopied] = useState(false);
  const [favoriteId, setFavoriteId] = useState<number | null>(null);

  // Conversation Mode State
  const [convoText1, setConvoText1] = useState('');
  const [convoTrans1, setConvoTrans1] = useState('');
  const [convoPron1, setConvoPron1] = useState('');
  
  const [convoText2, setConvoText2] = useState('');
  const [convoTrans2, setConvoTrans2] = useState('');
  const [convoPron2, setConvoPron2] = useState('');
  const [convoActive, setConvoActive] = useState<1 | 2>(1);

  // Load history
  const loadHistory = async () => {
    try {
      const records = await dbService.getTranslations();
      setHistory(records);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  // Swap Languages
  const handleSwapLanguages = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setInputText(translatedText);
    setTranslatedText(inputText);
    setPronunciation('');
    setLiteralMeaning('');
    setFavoriteId(null);
  };

  // Perform translation
  const handleTranslate = async (textToTranslate = inputText) => {
    if (!textToTranslate.trim()) return;
    setLoading(true);
    setFavoriteId(null);

    // 1. OFFLINE FALLBACK DICTIONARY CHECK FIRST (FAST & NO NETWORK REQUIRED)
    // If the text matches a greeting/food item or emergency in our static phrasebook
    let fallbackFound = false;
    const cleanText = textToTranslate.trim().toLowerCase();

    if (!isOnline) {
      // Check static phrasebook templates
      for (const cat of Object.keys(STATIC_PHRASEBOOK)) {
        const item = STATIC_PHRASEBOOK[cat].find(
          (p) => p.phrase.toLowerCase() === cleanText
        );
        if (item && targetLang === 'French') {
          setTranslatedText(item.translation);
          setPronunciation(item.pronunciation);
          setLiteralMeaning(`Static Offline Match (${cat})`);
          fallbackFound = true;
          break;
        }
      }
    }

    if (fallbackFound) {
      // Save static translate to DB
      const record = {
        sourceText: textToTranslate,
        sourceLang,
        targetLang,
        translatedText: translatedText || "Match",
        pronunciation: pronunciation || "Match",
        literalMeaning: "Static Match",
        isFavorite: false,
        timestamp: Date.now()
      };
      await dbService.addTranslation(record);
      loadHistory();
      setLoading(false);
      return;
    }

    // 2. CONNECT TO LOCAL GEMMA SERVER
    try {
      if (isOnline) {
        const res = await translateText(textToTranslate, sourceLang, targetLang);
        setTranslatedText(res.translation);
        setPronunciation(res.pronunciation);
        setLiteralMeaning(res.literal_meaning);

        // Store in IndexedDB
        const record = {
          sourceText: textToTranslate,
          sourceLang,
          targetLang,
          translatedText: res.translation,
          pronunciation: res.pronunciation,
          literalMeaning: res.literal_meaning,
          isFavorite: false,
          timestamp: Date.now()
        };
        const id = await dbService.addTranslation(record);
        // Track record id in case we favorite it immediately
        setFavoriteId(id);
        loadHistory();
      } else {
        // Mock translate if completely offline and not in static dictionary
        const mockTranslation = `[Offline Mode] Unable to translate "${textToTranslate}". Connect to Gemma.`;
        setTranslatedText(mockTranslation);
        setPronunciation("N/A");
        setLiteralMeaning("Please start the llama-server.exe to translate custom sentences.");
      }
    } catch (e: any) {
      console.error(e);
      const isTimeout = e?.message?.includes('taking longer than expected');
      setTranslatedText(isTimeout ? "Gemma is taking longer than expected." : "Translation Error. Please verify local server is running.");
    } finally {
      setLoading(false);
    }
  };

  // Perform translation in conversation mode
  const handleConvoTranslate = async (user: 1 | 2) => {
    const isUser1 = user === 1;
    const text = isUser1 ? convoText1 : convoText2;
    if (!text.trim()) return;

    setLoading(true);
    const src = isUser1 ? sourceLang : targetLang;
    const dest = isUser1 ? targetLang : sourceLang;

    try {
      if (isOnline) {
        const res = await translateText(text, src, dest);
        if (isUser1) {
          setConvoTrans1(res.translation);
          setConvoPron1(res.pronunciation);
        } else {
          setConvoTrans2(res.translation);
          setConvoPron2(res.pronunciation);
        }

        // Store record
        await dbService.addTranslation({
          sourceText: text,
          sourceLang: src,
          targetLang: dest,
          translatedText: res.translation,
          pronunciation: res.pronunciation,
          literalMeaning: res.literal_meaning,
          isFavorite: false,
          timestamp: Date.now()
        });
        loadHistory();
      } else {
        const fallbackMsg = `[Offline] ${text}`;
        if (isUser1) {
          setConvoTrans1(fallbackMsg);
          setConvoPron1("N/A");
        } else {
          setConvoTrans2(fallbackMsg);
          setConvoPron2("N/A");
        }
      }
    } catch (e: any) {
      console.error(e);
      const isTimeout = e?.message?.includes('taking longer than expected');
      const errorMsg = isTimeout ? "Gemma is taking longer than expected." : "Error: Cannot reach local Gemma.";
      if (isUser1) {
        setConvoTrans1(errorMsg);
        setConvoPron1("N/A");
      } else {
        setConvoTrans2(errorMsg);
        setConvoPron2("N/A");
      }
    } finally {
      setLoading(false);
    }
  };

  // Text-To-Speech (Works offline using native Web Speech Synthesis API!)
  const handleSpeak = (text: string, langName: string) => {
    if (!text) return;
    const synth = window.speechSynthesis;
    if (!synth) return;

    const utterance = new SpeechSynthesisUtterance(text);
    // Rough language mapping for browser voices
    const langMap: Record<string, string> = {
      English: 'en-US', French: 'fr-FR', Spanish: 'es-ES',
      German: 'de-DE', Portuguese: 'pt-PT', Chinese: 'zh-CN', Arabic: 'ar-SA'
    };
    if (langMap[langName]) {
      utterance.lang = langMap[langName];
    }
    synth.speak(utterance);
  };

  // Copy to Clipboard
  const handleCopyToClipboard = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Favorite translation toggling
  const handleToggleFavorite = async (record: TranslationRecord) => {
    if (!record.id) return;
    const nextState = !record.isFavorite;
    await dbService.toggleFavoriteTranslation(record.id, nextState);
    loadHistory();
  };

  return (
    <div className="space-y-4">
      {/* Mode Selector */}
      <div className="flex rounded-xl p-1 bg-slate-900 border border-slate-800">
        <button
          onClick={() => setMode('text')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer ${mode === 'text' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <Languages className="w-4 h-4" />
          Text Mode
        </button>
        <button
          onClick={() => setMode('conversation')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer ${mode === 'conversation' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <MessageSquare className="w-4 h-4" />
          Conversation Split
        </button>
      </div>

      {mode === 'text' ? (
        /* STANDARD TEXT TRANSLATION */
        <div className="space-y-4">
          {/* Language Selector Header */}
          <div className="flex items-center justify-between gap-2 p-3 rounded-2xl glass-card">
            {/* Source Lang dropdown */}
            <select
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="bg-slate-900/60 text-slate-200 font-semibold text-xs border border-slate-800 rounded-lg p-2 flex-1 cursor-pointer focus:outline-none focus:border-blue-500"
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>

            <button
              onClick={handleSwapLanguages}
              className="p-2 bg-slate-800/80 hover:bg-slate-700/80 rounded-xl text-slate-300 border border-slate-700/50 cursor-pointer"
            >
              <ArrowUpDown className="w-4 h-4 rotate-90" />
            </button>

            {/* Target Lang dropdown */}
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="bg-slate-900/60 text-slate-200 font-semibold text-xs border border-slate-800 rounded-lg p-2 flex-1 cursor-pointer focus:outline-none focus:border-blue-500"
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>

          {/* Text Inputs */}
          <div className="space-y-3">
            {/* Input Card */}
            <div className="rounded-2xl p-4 glass-card relative focus-within:border-blue-500/50 transition-all">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Type anything in ${sourceLang}...`}
                className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none min-h-[100px] resize-none"
              ></textarea>
              <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-800/50">
                <button
                  onClick={() => handleSpeak(inputText, sourceLang)}
                  disabled={!inputText.trim()}
                  className="p-2 text-slate-400 hover:text-slate-200 disabled:opacity-30 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleTranslate()}
                  disabled={loading || !inputText.trim()}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {loading ? 'Translating...' : 'Translate'}
                </button>
              </div>
            </div>

            {/* Output Card */}
            {translatedText && (
              <div className="rounded-2xl p-4 glass-card bg-slate-900/40 glow-secondary border-blue-500/10 space-y-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{targetLang} Translation</span>
                  <p className="text-base font-bold text-blue-400 mt-1">{translatedText}</p>
                </div>

                {pronunciation && pronunciation !== 'N/A' && (
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pronunciation Guide</span>
                    <p className="text-xs italic text-slate-300 mt-0.5 font-mono">{pronunciation}</p>
                  </div>
                )}

                {literalMeaning && (
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Literal Breakdown</span>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{literalMeaning}</p>
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-2 border-t border-slate-800/50">
                  <button
                    onClick={() => handleSpeak(translatedText, targetLang)}
                    className="p-1.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                    title="Speak Translation"
                  >
                    <Volume2 className="w-4.5 h-4.5" />
                  </button>
                  <button
                    onClick={() => handleCopyToClipboard(translatedText)}
                    className="p-1.5 text-slate-400 hover:text-slate-200 cursor-pointer relative"
                    title="Copy to Clipboard"
                  >
                    <Copy className="w-4.5 h-4.5" />
                    {copied && <span className="absolute -top-7 right-0 text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-300 border border-slate-700">Copied!</span>}
                  </button>
                  {favoriteId && (
                    <button
                      onClick={async () => {
                        const rec = history.find(h => h.id === favoriteId);
                        if (rec) {
                          await handleToggleFavorite(rec);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-amber-400 cursor-pointer"
                    >
                      <Star className={`w-4.5 h-4.5 ${history.find(h => h.id === favoriteId)?.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Translation History */}
          <div className="space-y-2.5 mt-2">
            <div className="flex items-center gap-2 text-slate-300 font-bold px-1 text-sm">
              <History className="w-4 h-4 text-blue-400" />
              <h3>Translation History</h3>
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6 glass-card rounded-2xl">No translations saved. Translate your first sentence!</p>
            ) : (
              <div className="space-y-2">
                {history.map((record) => (
                  <div key={record.id} className="p-3 rounded-2xl glass-card flex justify-between items-center gap-4 text-xs">
                    <div className="space-y-1 flex-1">
                      <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                        {record.sourceLang} → {record.targetLang}
                      </div>
                      <p className="text-slate-300 font-medium">{record.sourceText}</p>
                      <p className="text-blue-400 font-bold mt-0.5">{record.translatedText}</p>
                      {record.pronunciation && record.pronunciation !== 'N/A' && (
                        <p className="text-[10px] italic text-slate-500 font-mono mt-0.5">"{record.pronunciation}"</p>
                      )}
                    </div>
                    <button
                      onClick={() => handleToggleFavorite(record)}
                      className="p-2 text-slate-500 hover:text-amber-400 cursor-pointer"
                    >
                      <Star className={`w-4 h-4 ${record.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* CONVERSATION SPLIT SCREEN MODE */
        <div className="flex flex-col gap-4 min-h-[460px]">
          {/* Person 1 (Top Side - Flipped for face to face view!) */}
          <div className="flex-1 rounded-2xl p-4 glass-card border-blue-500/10 flex flex-col justify-between transform rotate-180 text-right bg-slate-950/40">
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">{sourceLang} Speaker (User 1)</span>
              <textarea
                value={convoText1}
                onChange={(e) => setConvoText1(e.target.value)}
                placeholder={`Type to translate to ${targetLang}...`}
                className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-600 focus:outline-none resize-none text-right"
              ></textarea>
              {convoTrans1 && (
                <div className="pt-2 border-t border-slate-900 text-right space-y-1">
                  <p className="font-extrabold text-blue-400 text-sm">{convoTrans1}</p>
                  {convoPron1 && convoPron1 !== 'N/A' && (
                    <p className="text-[10px] text-slate-400 italic font-mono">"{convoPron1}"</p>
                  )}
                </div>
              )}
            </div>
            
            <div className="flex items-center justify-between mt-4">
              <button
                onClick={() => handleConvoTranslate(1)}
                disabled={loading || !convoText1.trim()}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white rounded-lg cursor-pointer"
              >
                Send ({targetLang})
              </button>
              <button
                onClick={() => handleSpeak(convoTrans1, targetLang)}
                disabled={!convoTrans1}
                className="p-2 text-slate-400 hover:text-slate-200 disabled:opacity-30 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Divider */}
          <div className="h-px bg-slate-800 flex items-center justify-center my-1">
            <span className="px-3 bg-slate-950 text-[10px] text-slate-500 uppercase tracking-wider font-extrabold">Face to Face Dialogue</span>
          </div>

          {/* Person 2 (Bottom Side - Normal View) */}
          <div className="flex-1 rounded-2xl p-4 glass-card border-emerald-500/10 flex flex-col justify-between bg-slate-900/20">
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">{targetLang} Speaker (User 2)</span>
              <textarea
                value={convoText2}
                onChange={(e) => setConvoText2(e.target.value)}
                placeholder={`Type to translate to ${sourceLang}...`}
                className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-600 focus:outline-none resize-none"
              ></textarea>
              {convoTrans2 && (
                <div className="pt-2 border-t border-slate-900 text-left space-y-1">
                  <p className="font-extrabold text-emerald-400 text-sm">{convoTrans2}</p>
                  {convoPron2 && convoPron2 !== 'N/A' && (
                    <p className="text-[10px] text-slate-400 italic font-mono">"{convoPron2}"</p>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-4">
              <button
                onClick={() => handleSpeak(convoTrans2, sourceLang)}
                disabled={!convoTrans2}
                className="p-2 text-slate-400 hover:text-slate-200 disabled:opacity-30 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleConvoTranslate(2)}
                disabled={loading || !convoText2.trim()}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white rounded-lg cursor-pointer"
              >
                Send ({sourceLang})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default Translate;
