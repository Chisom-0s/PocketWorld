import React from 'react';
import { HashRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import { 
  Home as HomeIcon, Languages, GraduationCap, Map, 
  AlertTriangle, MoreHorizontal, Sparkles, ShieldAlert 
} from 'lucide-react';
import { GemmaProvider, useGemma } from './context/GemmaContext';
import { Home } from './pages/Home';
import { Translate } from './pages/Translate';
import { Learn } from './pages/Learn';
import { Maps } from './pages/Maps';
import { Emergency } from './pages/Emergency';
import { More } from './pages/More';
import { DemoTour } from './components/DemoTour';

const AppContent: React.FC = () => {
  const { isOnline } = useGemma();

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-0 sm:p-4 text-slate-100 selection:bg-blue-600/30 selection:text-white">
      {/* Immersive background decoration (glowing mesh grids) */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-600/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main device container (feels like a premium travel gadget) */}
      <div className="relative w-full max-w-lg min-h-screen sm:min-h-[840px] sm:max-h-[920px] sm:rounded-[40px] border border-transparent sm:border-slate-800/80 bg-slate-950/80 sm:backdrop-blur-xl sm:shadow-2xl overflow-hidden flex flex-col z-10 safe-padding-bottom">
        
        {/* Device camera notch simulation for premium physical feel */}
        <div className="hidden sm:block absolute top-2 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-950 rounded-full border border-slate-900 z-50"></div>

        {/* Global App Header */}
        <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-900/60 px-5 pt-5 pb-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-gradient-to-tr from-blue-600 to-emerald-500">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-extrabold text-sm tracking-tight text-gradient">
              PocketWorld
            </span>
          </div>

          {/* Quick Offline indicator */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800">
            <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
            <span className="text-[10px] font-bold text-slate-400">
              {isOnline ? 'LOCAL AI' : 'OFFLINE MODE'}
            </span>
          </div>
        </header>

        {/* Scrollable Viewport Page Area */}
        <main className="flex-1 overflow-y-auto px-5 py-4 pb-28">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/translate" element={<Translate />} />
            <Route path="/learn" element={<Learn />} />
            <Route path="/maps" element={<Maps />} />
            <Route path="/emergency" element={<Emergency />} />
            <Route path="/more" element={<More />} />
          </Routes>
        </main>

        {/* Global guided simulation walkthrough overlays */}
        <DemoTour />

        {/* Bottom Navigation Dock Bar */}
        <nav className="absolute bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-lg border-t border-slate-900/80 px-4 pt-2.5 pb-5 flex justify-between items-center text-center">
          <NavLink 
            to="/" 
            className={({ isActive }) => 
              `flex flex-col items-center gap-1 text-[10px] font-extrabold flex-1 transition-all ${isActive ? 'text-blue-500' : 'text-slate-500 hover:text-slate-400'}`
            }
          >
            <HomeIcon className="w-5 h-5" />
            <span>Home</span>
          </NavLink>

          <NavLink 
            to="/translate" 
            className={({ isActive }) => 
              `flex flex-col items-center gap-1 text-[10px] font-extrabold flex-1 transition-all ${isActive ? 'text-blue-500' : 'text-slate-500 hover:text-slate-400'}`
            }
          >
            <Languages className="w-5 h-5" />
            <span>Translate</span>
          </NavLink>

          <NavLink 
            to="/learn" 
            className={({ isActive }) => 
              `flex flex-col items-center gap-1 text-[10px] font-extrabold flex-1 transition-all ${isActive ? 'text-blue-500' : 'text-slate-500 hover:text-slate-400'}`
            }
          >
            <GraduationCap className="w-5 h-5" />
            <span>Learn</span>
          </NavLink>

          <NavLink 
            to="/maps" 
            className={({ isActive }) => 
              `flex flex-col items-center gap-1 text-[10px] font-extrabold flex-1 transition-all ${isActive ? 'text-blue-500' : 'text-slate-500 hover:text-slate-400'}`
            }
          >
            <Map className="w-5 h-5" />
            <span>Maps</span>
          </NavLink>

          <NavLink 
            to="/emergency" 
            className={({ isActive }) => 
              `flex flex-col items-center gap-1 text-[10px] font-extrabold flex-1 transition-all ${isActive ? 'text-red-500 animate-pulse glow-danger' : 'text-slate-500 hover:text-slate-400'}`
            }
          >
            <AlertTriangle className="w-5 h-5" />
            <span>Emergency</span>
          </NavLink>

          <NavLink 
            to="/more" 
            className={({ isActive }) => 
              `flex flex-col items-center gap-1 text-[10px] font-extrabold flex-1 transition-all ${isActive ? 'text-blue-500' : 'text-slate-500 hover:text-slate-400'}`
            }
          >
            <MoreHorizontal className="w-5 h-5" />
            <span>More</span>
          </NavLink>
        </nav>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <GemmaProvider>
      <Router>
        <AppContent />
      </Router>
    </GemmaProvider>
  );
};

export default App;
