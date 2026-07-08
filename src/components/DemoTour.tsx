import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Sparkles, ArrowRight, ArrowLeft, X, MapPin, Navigation, Search, AlertTriangle, GraduationCap } from 'lucide-react';
import { dbService } from '../services/db';

interface TourStep {
  title: string;
  scenario: string;
  instructions: string;
  targetPath: string;
  action: () => void;
  icon: React.ReactNode;
}

export const DemoTour: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [active, setActive] = useState(false);
  const [step, setStep] = useState(0);

  // Monitor DB setting to see if demo is triggered
  useEffect(() => {
    const checkDemoTrigger = setInterval(async () => {
      try {
        const demoStatus = await dbService.getSetting('demo_active');
        if (demoStatus === true) {
          setActive(true);
          await dbService.saveSetting('demo_active', false); // reset trigger
        }
      } catch (e) {
        // Ignored
      }
    }, 1000);

    return () => clearInterval(checkDemoTrigger);
  }, []);

  const tourSteps: TourStep[] = [
    {
      title: "1. Arrive at Onitsha Tracas Park",
      scenario: "Two newly admitted students arrive at Onitsha with poor internet. They need to find their way to COOU Uli Campus.",
      instructions: "View the route from Tracas Motor Park to COOU Main Gate on the offline campus map.",
      targetPath: "/maps",
      icon: <Navigation className="w-5 h-5 text-purple-400" />,
      action: () => {
        navigate('/maps?lat=6.1450&lng=6.7867');
      }
    },
    {
      title: "2. Arrive at COOU Main Gate",
      scenario: "After a 2-hour bus ride, the students arrive at COOU Uli Main Gate. They need to find the Administrative Building for clearance.",
      instructions: "Use the campus navigator to find the Admin Building and navigate there from the Main Gate.",
      targetPath: "/maps",
      icon: <MapPin className="w-5 h-5 text-emerald-400" />,
      action: () => {
        navigate('/maps?lat=5.7935&lng=6.8330');
      }
    },
    {
      title: "3. Find the Library (Offline Search)",
      scenario: "After clearance, the students want to find the University Library to study. They use PocketWorld's offline search.",
      instructions: "Search for 'Library' in the campus search bar — it works completely offline!",
      targetPath: "/maps",
      icon: <Search className="w-5 h-5 text-sky-400" />,
      action: () => {
        navigate('/maps?lat=5.7918&lng=6.8365');
      }
    },
    {
      title: "4. Emergency: 'I Am Lost!'",
      scenario: "One student gets disoriented trying to find the Hostels at night. They press the 'I Am Lost' button.",
      instructions: "PocketWorld highlights all major landmarks and shows the nearest safe location with directions.",
      targetPath: "/maps",
      icon: <AlertTriangle className="w-5 h-5 text-red-500 animate-pulse" />,
      action: () => {
        navigate('/maps?lat=5.7920&lng=6.8340');
      }
    }
  ];

  const handleNext = () => {
    if (step < tourSteps.length - 1) {
      const nextStep = step + 1;
      setStep(nextStep);
      tourSteps[nextStep].action();
    } else {
      setActive(false);
      setStep(0);
    }
  };

  const handlePrev = () => {
    if (step > 0) {
      const prevStep = step - 1;
      setStep(prevStep);
      tourSteps[prevStep].action();
    }
  };

  const handleStartDemo = () => {
    setStep(0);
    setActive(true);
    tourSteps[0].action();
  };

  // Listen to a custom window event or export start functions
  useEffect(() => {
    (window as any).startPocketWorldDemo = handleStartDemo;
  }, []);

  if (!active) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 md:max-w-md md:mx-auto rounded-3xl p-5 border border-blue-500/30 glass-panel glow-secondary text-xs shadow-2xl space-y-3.5">
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-850 pb-2.5">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-blue-400 animate-pulse" />
          <span className="font-extrabold text-[11px] text-blue-400 uppercase tracking-wider">COOU Uli Campus Demo</span>
        </div>
        <button
          onClick={() => setActive(false)}
          className="p-1 hover:bg-slate-900 rounded-lg text-slate-500 hover:text-slate-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scenario & Instructions */}
      <div className="flex gap-3 items-start">
        <div className="p-2.5 bg-slate-900 rounded-2xl border border-slate-850 flex-shrink-0">
          {tourSteps[step].icon}
        </div>
        <div className="space-y-1">
          <h4 className="font-extrabold text-slate-200 text-xs">{tourSteps[step].title}</h4>
          <p className="text-slate-400 text-[11px] leading-relaxed">{tourSteps[step].scenario}</p>
          <p className="text-[10px] text-blue-400 font-bold italic mt-1 bg-blue-500/5 p-2 rounded-lg border border-blue-500/10">
            Guidance: {tourSteps[step].instructions}
          </p>
        </div>
      </div>

      {/* Progress & Nav Buttons */}
      <div className="flex justify-between items-center pt-2.5 border-t border-slate-850 text-[10px]">
        <span className="font-mono text-slate-500 font-bold">Step {step + 1} of {tourSteps.length}</span>
        
        <div className="flex gap-2">
          <button
            onClick={handlePrev}
            disabled={step === 0}
            className="py-1.5 px-3 bg-slate-900 border border-slate-800 disabled:opacity-30 rounded-xl text-slate-300 font-bold flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3 h-3" />
            Prev
          </button>
          <button
            onClick={handleNext}
            className="py-1.5 px-3 bg-blue-600 hover:bg-blue-500 rounded-xl text-white font-bold flex items-center gap-1 cursor-pointer shadow"
          >
            {step === tourSteps.length - 1 ? 'Finish' : 'Next Step'}
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
export default DemoTour;
