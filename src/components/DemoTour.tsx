import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Sparkles, ArrowRight, ArrowLeft, X, Check, MapPin, MessageSquare, AlertTriangle, HelpCircle } from 'lucide-react';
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
      title: "1. Land at CDG Airport (Offline Maps)",
      scenario: "Tobi (Nigerian student) lands in Paris with no internet. He must find transit to his hotel.",
      instructions: "Click to explore the offline map of CDG Airport and fly to your hotel destination.",
      targetPath: "/maps",
      icon: <MapPin className="w-5 h-5 text-sky-400" />,
      action: () => {
        navigate('/maps?lat=49.0097&lng=2.5479');
      }
    },
    {
      title: "2. Speak with Ticket Clerk (Translator)",
      scenario: "Tobi is at the airport train station but the clerk only speaks French. He needs to ask how to buy a ticket.",
      instructions: "We will auto-populate the translation text to ask: 'Where is the train station?'",
      targetPath: "/translate",
      icon: <MessageSquare className="w-5 h-5 text-blue-400" />,
      action: () => {
        navigate('/translate');
        // Let's seed a small timeout so the DOM mounts, then fill the inputs
        setTimeout(() => {
          const textarea = document.querySelector('textarea');
          if (textarea) {
            const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
            nativeInputValueSetter?.call(textarea, "Where is the train station?");
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }, 300);
      }
    },
    {
      title: "3. Dining Allergies (Survival Phrasebook)",
      scenario: "Tobi reaches hotel and goes out for dinner. He has a peanut allergy and must tell the waiter.",
      instructions: "Open the offline food phrasebook to view the safety warning for nut allergies.",
      targetPath: "/more",
      icon: <HelpCircle className="w-5 h-5 text-amber-400" />,
      action: () => {
        navigate('/more?tab=phrasebook');
      }
    },
    {
      title: "4. Crisis: Medical Emergency (Emergency Mode)",
      scenario: "Tobi wakes up feeling ill in his hotel. He needs a doctor immediately.",
      instructions: "Open the high-contrast Emergency Mode to translate 'Hospital / I need a doctor' to French.",
      targetPath: "/emergency",
      icon: <AlertTriangle className="w-5 h-5 text-red-500 animate-pulse" />,
      action: () => {
        navigate('/emergency');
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
          <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
          <span className="font-extrabold text-[11px] text-blue-400 uppercase tracking-wider">Paris Survival Demo</span>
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
