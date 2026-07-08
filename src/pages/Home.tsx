import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Globe, Languages, GraduationCap, Map, 
  AlertTriangle, BookOpen, Star, History, Bookmark, ArrowRight,
  Footprints, MapPin, Navigation, Sparkles
} from 'lucide-react';
import { useGemma } from '../context/GemmaContext';
import { dbService, TranslationRecord, PlaceRecord } from '../services/db';

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const { isOnline, modelName } = useGemma();
  const [recentTranslations, setRecentTranslations] = useState<TranslationRecord[]>([]);
  const [savedPlaces, setSavedPlaces] = useState<PlaceRecord[]>([]);
  const [tileCount, setTileCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const trans = await dbService.getTranslations();
        setRecentTranslations(trans.slice(0, 3)); // show top 3

        const places = await dbService.getPlaces();
        setSavedPlaces(places.slice(0, 3)); // show top 3

        const count = await dbService.getMapTileCount();
        setTileCount(count);
      } catch (e) {
        console.error('Error fetching home dashboard data', e);
      }
    };
    fetchData();
  }, []);

  const quickActions = [
    { title: 'Translate', icon: <Languages className="w-6 h-6 text-blue-500" />, path: '/translate', description: 'Bilingual offline translator' },
    { title: 'Language Tutor', icon: <GraduationCap className="w-6 h-6 text-emerald-500" />, path: '/learn', description: 'Lessons & interactive quizzes' },
    { title: 'Campus Maps', icon: <Map className="w-6 h-6 text-sky-500" />, path: '/maps', description: 'Offline campus navigator' },
    { title: 'Emergency', icon: <AlertTriangle className="w-6 h-6 text-red-500 animate-pulse" />, path: '/emergency', description: 'Immediate help translation' },
    { title: 'Phrasebook', icon: <BookOpen className="w-6 h-6 text-amber-500" />, path: '/more?tab=phrasebook', description: 'Survival phrase lists' },
    { title: 'Cultural Guide', icon: <Globe className="w-6 h-6 text-purple-500" />, path: '/more?tab=culture', description: 'Etiquette and custom guides' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Welcome */}
      <div className="relative rounded-3xl p-6 overflow-hidden glass-panel glow-secondary">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl"></div>
        
        <div className="relative z-10 space-y-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-500/10 border border-blue-500/20 text-blue-400">
            v1.0.0 Stable
          </span>
          <h1 className="text-3xl font-extrabold text-gradient">PocketWorld</h1>
          <p className="text-slate-400 text-sm max-w-sm">
            Your entire world, completely offline. Survive and communicate anywhere.
          </p>

          {/* Connection Status Panel */}
          <div className="mt-4 pt-4 border-t border-slate-800/60 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`}></span>
              <span className={`w-2.5 h-2.5 rounded-full absolute ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
              <span className="font-semibold text-slate-300">
                {isOnline ? 'Gemma Local Server Connected' : 'Offline Fallback Active'}
              </span>
            </div>
            {isOnline && (
              <span className="text-slate-500 font-mono hidden xs:inline">
                {modelName}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* CAMPUS NAVIGATION HERO CARD */}
      {/* ================================================================== */}
      <div className="relative rounded-3xl p-5 overflow-hidden bg-gradient-to-br from-blue-950/60 to-emerald-950/40 border border-blue-500/15">
        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/5 rounded-full blur-3xl"></div>

        <div className="relative z-10 space-y-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500">
              <GraduationCap className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-400">Featured Demo</span>
              <h3 className="text-sm font-bold text-slate-200">First Day at COOU Uli</h3>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Two newly admitted students arrive at COOU Uli for the first time. Internet connectivity is poor. PocketWorld guides them from Onitsha to the campus and helps them find everything — completely offline.
          </p>

          <div className="flex flex-wrap gap-1.5">
            {['Offline Maps', 'Saved Routes', 'Campus Tour', 'AI Guide', 'I Am Lost'].map(tag => (
              <span key={tag} className="text-[9px] bg-blue-500/10 border border-blue-500/15 text-blue-400 px-2 py-0.5 rounded-full font-bold">
                {tag}
              </span>
            ))}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              onClick={() => navigate('/maps')}
              className="flex-1 py-2.5 bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-blue-500/20"
            >
              <Footprints className="w-4 h-4" />
              Explore Campus
            </button>
            <button
              onClick={() => {
                dbService.saveSetting('demo_active', true);
                navigate('/maps');
              }}
              className="py-2.5 px-4 bg-slate-900/60 border border-slate-800 hover:border-blue-500/30 text-slate-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              Demo
            </button>
          </div>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="space-y-2.5">
        <h2 className="text-lg font-bold text-slate-200 px-1">Quick Tools</h2>
        <div className="grid grid-cols-2 gap-3">
          {quickActions.map((action, idx) => (
            <button
              key={idx}
              onClick={() => navigate(action.path)}
              className="flex flex-col items-start text-left p-4 rounded-2xl glass-card glass-card-hover w-full h-auto cursor-pointer"
            >
              <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 mb-3">
                {action.icon}
              </div>
              <span className="font-bold text-slate-200 text-sm">{action.title}</span>
              <span className="text-[11px] text-slate-500 mt-1 line-clamp-1">{action.description}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Daily Challenge / Lesson Card */}
      <div className="rounded-2xl p-4 glass-card border-emerald-500/20 bg-gradient-to-r from-slate-900/40 to-emerald-950/20 flex items-center justify-between">
        <div className="space-y-1">
          <span className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-400">Daily Challenge</span>
          <h3 className="text-sm font-bold text-slate-200">Learn 5 greetings in Swahili</h3>
          <p className="text-xs text-slate-400">Boost your vocabulary offline today.</p>
        </div>
        <button
          onClick={() => navigate('/learn?lang=Swahili&topic=Greetings')}
          className="p-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-xl"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      {/* Dashboard Lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Recent Translations */}
        <div className="rounded-2xl p-4 glass-card space-y-3">
          <div className="flex items-center gap-2 text-slate-300 font-bold border-b border-slate-800 pb-2">
            <History className="w-4 h-4 text-blue-400" />
            <h3 className="text-sm">Recent Translations</h3>
          </div>
          {recentTranslations.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">No translations yet. Start translating text or speech!</p>
          ) : (
            <div className="space-y-2">
              {recentTranslations.map((t) => (
                <div key={t.id} className="p-2.5 rounded-xl bg-slate-900/40 border border-slate-800/80 text-xs">
                  <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                    <span>{t.sourceLang} → {t.targetLang}</span>
                    {t.isFavorite && <Star className="w-3 h-3 fill-amber-400 text-amber-400" />}
                  </div>
                  <p className="text-slate-300 font-medium">{t.sourceText}</p>
                  <p className="text-blue-400 font-semibold mt-1">{t.translatedText}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved Campus Locations & Offline Map Status */}
        <div className="rounded-2xl p-4 glass-card space-y-3">
          <div className="flex items-center gap-2 text-slate-300 font-bold border-b border-slate-800 pb-2">
            <Bookmark className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm">Campus Locations</h3>
          </div>
          {savedPlaces.length === 0 ? (
            <div className="space-y-2">
              <p className="text-xs text-slate-500 py-1">No saved places yet.</p>
              <div className="p-3 rounded-xl bg-sky-950/20 border border-sky-500/10 flex items-center justify-between text-xs text-slate-400">
                <span>Offline Map Cache</span>
                <span className="font-mono text-sky-400 font-bold">{tileCount} tiles saved</span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {savedPlaces.map((p) => (
                <div key={p.id} className="p-2.5 rounded-xl bg-slate-900/40 border border-slate-800/80 flex items-center justify-between text-xs cursor-pointer" onClick={() => navigate(`/maps?lat=${p.lat}&lng=${p.lng}`)}>
                  <div className="flex items-center gap-2">
                    {p.icon && <span className="text-base">{p.icon}</span>}
                    <div>
                      <p className="text-slate-300 font-bold">{p.name}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{p.category}</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-full">View</span>
                </div>
              ))}
              <div className="p-2 rounded-xl bg-sky-950/20 border border-sky-500/10 flex items-center justify-between text-[10px] text-slate-400">
                <span>Offline Map Cache</span>
                <span className="font-mono text-sky-400 font-bold">{tileCount} tiles</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
