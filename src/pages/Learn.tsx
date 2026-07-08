import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, Award, Play, ChevronRight, HelpCircle, 
  CheckCircle2, XCircle, RotateCcw, AlertTriangle, BookOpen, Volume2 
} from 'lucide-react';
import { useGemma } from '../context/GemmaContext';
import { teachLanguage, LessonResponse } from '../services/gemma';
import { dbService } from '../services/db';

const LANGUAGES = ['French', 'Spanish', 'Swahili', 'German', 'Portuguese', 'Arabic'];
const TOPICS = [
  { id: 'greetings', title: 'Greetings & Essentials', icon: '👋' },
  { id: 'dining', title: 'Ordering Food', icon: '🍽️' },
  { id: 'directions', title: 'Asking Directions', icon: '🗺️' },
  { id: 'shopping', title: 'Shopping & Prices', icon: '🛍️' },
  { id: 'emergency', title: 'Emergency Actions', icon: '🚨' }
];

// High-quality static lessons for offline use
const STATIC_LESSONS: Record<string, Record<string, LessonResponse>> = {
  French: {
    greetings: {
      title: "French Greetings & Essentials",
      explanation: "French greetings vary by time of day. Bonjour (good day) is universal for morning/afternoon. Salut is informal. Always add 's'il vous plaît' (please) and 'merci' (thank you) for politeness.",
      vocabulary: [
        { word: "Bonjour", translation: "Hello / Good day", pronunciation: "Bon-zhoor" },
        { word: "Au revoir", translation: "Goodbye", pronunciation: "Oh ruh-vwahr" },
        { word: "S'il vous plaît", translation: "Please", pronunciation: "Seel voo play" },
        { word: "Merci", translation: "Thank you", pronunciation: "Mair-see" }
      ],
      examples: [
        { phrase: "Bonjour, comment ça va ?", translation: "Hello, how is it going?", pronunciation: "Bon-zhoor, co-mong sah vah" },
        { phrase: "Un café, s'il vous plaît.", translation: "A coffee, please.", pronunciation: "Ung kah-fay, seel voo play" }
      ],
      quiz: [
        {
          question: "How do you say 'Thank you' in French?",
          options: ["Bonjour", "Merci", "Salut", "S'il vous plaît"],
          answerIndex: 1,
          explanation: "'Merci' is thank you. 'Bonjour' is hello, and 's'il vous plaît' is please."
        },
        {
          question: "What is the polite way to say 'Please'?",
          options: ["Au revoir", "Salut", "S'il vous plaît", "Merci"],
          answerIndex: 2,
          explanation: "'S'il vous plaît' literally means 'if it pleases you'."
        }
      ]
    }
  },
  Spanish: {
    greetings: {
      title: "Spanish Greetings",
      explanation: "In Spanish, greetings are warm and frequent. 'Hola' is hello. 'Buenos días' is for morning, 'Buenas tardes' is afternoon, and 'Buenas noches' is evening. 'Por favor' means please and 'Gracias' means thank you.",
      vocabulary: [
        { word: "Hola", translation: "Hello", pronunciation: "Oh-lah" },
        { word: "Buenos días", translation: "Good morning", pronunciation: "Bweh-nos dee-as" },
        { word: "Gracias", translation: "Thank you", pronunciation: "Grah-cyas" },
        { word: "Adiós", translation: "Goodbye", pronunciation: "Ah-dyos" }
      ],
      examples: [
        { phrase: "Hola, ¿cómo estás?", translation: "Hello, how are you?", pronunciation: "Oh-lah, co-mo es-tahs" },
        { phrase: "Muchas gracias por la comida.", translation: "Thank you very much for the food.", pronunciation: "Moo-chas grah-cyas por lah co-mee-dah" }
      ],
      quiz: [
        {
          question: "What does 'Buenos días' mean?",
          options: ["Good morning", "Good afternoon", "Good night", "Goodbye"],
          answerIndex: 0,
          explanation: "'Buenos días' is morning. 'Buenas tardes' is afternoon."
        },
        {
          question: "How do you say 'Thank you' in Spanish?",
          options: ["Hola", "Adiós", "Gracias", "Por favor"],
          answerIndex: 2,
          explanation: "'Gracias' is thank you. 'Por favor' is please."
        }
      ]
    }
  }
};

export const Learn: React.FC = () => {
  const { isOnline } = useGemma();
  
  // Selection States
  const [targetLang, setTargetLang] = useState('French');
  const [level, setLevel] = useState<'Beginner' | 'Intermediate'>('Beginner');
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  
  // Lesson state
  const [loading, setLoading] = useState(false);
  const [lesson, setLesson] = useState<LessonResponse | null>(null);
  
  // Quiz tracking
  const [quizMode, setQuizMode] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);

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

  // Sound text-to-speech
  const handleSpeak = (text: string, lang: string) => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const utterance = new SpeechSynthesisUtterance(text);
    const langMap: Record<string, string> = {
      French: 'fr-FR', Spanish: 'es-ES', German: 'de-DE', Arabic: 'ar-SA'
    };
    if (langMap[lang]) {
      utterance.lang = langMap[lang];
    }
    synth.speak(utterance);
  };

  // Start lesson creation
  const handleStartLesson = async (topicId: string) => {
    if (loading) return;
    setSelectedTopic(topicId);
    setLoading(true);
    setLesson(null);
    setQuizMode(false);
    setCompleted(false);

    // 1. Check Offline Fallback Static database
    if (!isOnline && STATIC_LESSONS[targetLang]?.[topicId]) {
      setLesson(STATIC_LESSONS[targetLang][topicId]);
      setLoading(false);
      return;
    }

    // 2. Query Gemma server
    const controller = new AbortController();
    setAbortController(controller);

    try {
      if (isOnline) {
        const topicObj = TOPICS.find((t) => t.id === topicId);
        const res = await teachLanguage(targetLang, level, topicObj?.title || topicId, controller.signal);
        setLesson(res);
      } else {
        // Build basic offline generated skeleton if no static file exists
        setLesson({
          title: `${targetLang} ${level} - ${topicId}`,
          explanation: `Offline Mode. Connect to the local Gemma server to generate custom immersive lessons on this topic.`,
          vocabulary: [
            { word: "Practice", translation: "Connect Gemma", pronunciation: "N/A" }
          ],
          examples: [
            { phrase: "Start llama-server.exe for AI lessons.", translation: "Start local server", pronunciation: "N/A" }
          ],
          quiz: [
            {
              question: "Is the local AI server required for dynamic lessons?",
              options: ["Yes, to generate unique content", "No, we can read static guides", "Maybe", "I don't know"],
              answerIndex: 0,
              explanation: "Correct! The local server allows generating customizable dynamic lessons."
            }
          ]
        });
      }
    } catch (e: any) {
      console.error(e);
      setLesson({
        title: e.message || "Lesson Load Error",
        explanation: e.message === "Local AI server is offline." 
          ? "Local AI server is offline. Please start llama-server.exe to generate dynamic lessons."
          : e.message === "Gemma model is not loaded."
            ? "Gemma model is not loaded on the local server. Please load the model to proceed."
            : "Unable to parse lesson structure from server. Verify server configuration or try again.",
        vocabulary: [],
        examples: [],
        quiz: []
      });
    } finally {
      setAbortController(null);
      setLoading(false);
    }
  };

  // Quiz navigation
  const handleAnswerSelect = (index: number) => {
    if (quizSubmitted) return;
    setSelectedAnswer(index);
  };

  const handleAnswerSubmit = () => {
    if (selectedAnswer === null || !lesson) return;
    
    setQuizSubmitted(true);
    const correct = selectedAnswer === lesson.quiz[currentQuestion].answerIndex;
    if (correct) {
      setScore(score + 1);
    }

    // Save answer
    const newAnswers = [...quizAnswers];
    newAnswers[currentQuestion] = selectedAnswer;
    setQuizAnswers(newAnswers);
  };

  const handleNextQuestion = () => {
    if (!lesson) return;

    if (currentQuestion + 1 < lesson.quiz.length) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswer(null);
      setQuizSubmitted(false);
    } else {
      // Quiz finished
      setCompleted(true);
      saveProgress();
    }
  };

  const saveProgress = async () => {
    if (!lesson) return;
    try {
      const completionRecord = {
        key: `lesson_${targetLang}_${selectedTopic}`,
        value: {
          lang: targetLang,
          topic: selectedTopic,
          score,
          total: lesson.quiz.length,
          timestamp: Date.now()
        }
      };
      await dbService.saveSetting(completionRecord.key, completionRecord.value);
    } catch (e) {
      console.error(e);
    }
  };

  const resetQuiz = () => {
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setQuizSubmitted(false);
    setQuizAnswers([]);
    setScore(0);
    setCompleted(false);
  };

  return (
    <div className="space-y-4">
      {/* Selector Header */}
      {!lesson && (
        <div className="space-y-4">
          <div className="rounded-2xl p-4 glass-panel glow-secondary space-y-3">
            <div className="flex items-center gap-2 text-slate-300 font-bold">
              <GraduationCap className="w-5 h-5 text-emerald-400" />
              <h2 className="text-sm">Configure Tutor</h2>
            </div>
            
            <div className="flex gap-3">
              <div className="flex-1 space-y-1">
                <label className="text-[10px] text-slate-500 font-bold uppercase">Language</label>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  disabled={loading}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none cursor-pointer disabled:opacity-50"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>

              <div className="flex-1 space-y-1">
                <label className="text-[10px] text-slate-500 font-bold uppercase">Level</label>
                <div className="flex bg-slate-900 p-1 border border-slate-800 rounded-xl">
                  <button
                    onClick={() => setLevel('Beginner')}
                    disabled={loading}
                    className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg cursor-pointer ${level === 'Beginner' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400'} disabled:opacity-50`}
                  >
                    Beginner
                  </button>
                  <button
                    onClick={() => setLevel('Intermediate')}
                    disabled={loading}
                    className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg cursor-pointer ${level === 'Intermediate' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400'} disabled:opacity-50`}
                  >
                    Interm.
                  </button>
                </div>
              </div>
            </div>
            
            {/* Offline Health Warning */}
            {!isOnline && (
              <div className="flex items-center gap-2 p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-xl text-[11px]">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>Offline fallback active. Interactive pre-coded lessons are loaded for greetings.</span>
              </div>
            )}
          </div>

          {/* Topics Grid */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-400 px-1 uppercase tracking-wider">Select a Lesson Topic</h3>
            <div className="space-y-2">
              {TOPICS.map((topic) => (
                <button
                  key={topic.id}
                  onClick={() => handleStartLesson(topic.id)}
                  disabled={loading}
                  className="w-full p-4 rounded-2xl glass-card glass-card-hover flex items-center justify-between text-left cursor-pointer disabled:opacity-50"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{topic.icon}</span>
                    <div>
                      <h4 className="font-bold text-sm text-slate-200">{topic.title}</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Explore vocab & structure</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-600" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Loading States */}
      {loading && (
        <div className="py-20 flex flex-col items-center justify-center gap-4 text-center border border-emerald-500/20 bg-slate-900/40 rounded-2xl p-6">
          <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
          <div className="space-y-1">
            <p className="font-bold text-slate-200 text-sm">Gemma is generating a response locally…</p>
            <p className="text-xs text-slate-400">{elapsedSeconds} seconds elapsed.</p>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="px-4 py-2 bg-slate-900 border border-slate-800 hover:text-red-400 text-slate-400 rounded-xl text-xs font-extrabold cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Lesson View Panel */}
      {lesson && !loading && (
        <div className="space-y-4">
          {/* Header Panel */}
          <div className="flex justify-between items-center gap-3">
            <button
              onClick={() => setLesson(null)}
              className="px-3 py-1.5 bg-slate-900 border border-slate-800 hover:text-slate-200 rounded-xl text-slate-400 text-xs font-bold cursor-pointer"
            >
              ← Topics
            </button>
            <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
              {targetLang} ({level})
            </span>
          </div>

          {!quizMode ? (
            /* LESSON VIEW */
            <div className="space-y-4">
              {/* Concept Cards */}
              <div className="rounded-2xl p-4 glass-panel glow-accent space-y-2">
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Lesson Topic</span>
                <h3 className="text-lg font-bold text-slate-100">{lesson.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed pt-2 border-t border-slate-800/60">
                  {lesson.explanation}
                </p>
              </div>

              {/* Vocabulary Table */}
              {lesson.vocabulary.length > 0 && (
                <div className="rounded-2xl p-4 glass-card space-y-3">
                  <div className="flex items-center gap-2 text-slate-300 font-bold border-b border-slate-800 pb-2">
                    <BookOpen className="w-4 h-4 text-emerald-400" />
                    <h4 className="text-xs uppercase tracking-wider">Vocabulary Builder</h4>
                  </div>
                  <div className="divide-y divide-slate-850">
                    {lesson.vocabulary.map((vocab, idx) => (
                      <div key={idx} className="py-2.5 flex justify-between items-center text-xs">
                        <div>
                          <p className="font-bold text-slate-200">{vocab.word}</p>
                          <p className="text-[10px] text-slate-500 font-mono mt-0.5">Pronunciation: {vocab.pronunciation}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-slate-400 italic text-[11px]">{vocab.translation}</span>
                          <button
                            onClick={() => handleSpeak(vocab.word, targetLang)}
                            className="p-1.5 bg-slate-900 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Examples Table */}
              {lesson.examples.length > 0 && (
                <div className="rounded-2xl p-4 glass-card space-y-3">
                  <div className="flex items-center gap-2 text-slate-300 font-bold border-b border-slate-800 pb-2">
                    <GraduationCap className="w-4 h-4 text-sky-400" />
                    <h4 className="text-xs uppercase tracking-wider">Example Dialogue</h4>
                  </div>
                  <div className="space-y-3">
                    {lesson.examples.map((ex, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-900/40 border border-slate-800 text-xs space-y-1">
                        <div className="flex justify-between items-center">
                          <p className="font-bold text-emerald-400">{ex.phrase}</p>
                          <button
                            onClick={() => handleSpeak(ex.phrase, targetLang)}
                            className="p-1 bg-slate-900 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-500 font-mono">Pronunciation: {ex.pronunciation}</p>
                        <p className="text-[11px] text-slate-300 font-medium border-t border-slate-800/40 pt-1 mt-1">{ex.translation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quiz Trigger button */}
              {lesson.quiz.length > 0 && (
                <button
                  onClick={() => setQuizMode(true)}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md glow-accent"
                >
                  <Award className="w-4 h-4" />
                  Take Practice Quiz
                </button>
              )}
            </div>
          ) : (
            /* QUIZ SCREEN PANEL */
            <div className="space-y-4">
              {!completed ? (
                /* QUIZ ACTIVE QUESTION */
                <div className="rounded-2xl p-5 glass-card space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3 text-xs text-slate-500 font-bold">
                    <span>Question {currentQuestion + 1} of {lesson.quiz.length}</span>
                    <span>Score: {score}</span>
                  </div>

                  <h3 className="font-bold text-slate-100 text-base leading-relaxed">
                    {lesson.quiz[currentQuestion].question}
                  </h3>

                  <div className="space-y-2 pt-2">
                    {lesson.quiz[currentQuestion].options.map((option, idx) => {
                      const isSelected = selectedAnswer === idx;
                      const isCorrect = idx === lesson.quiz[currentQuestion].answerIndex;
                      
                      let btnStyle = "border-slate-850 hover:border-slate-700 bg-slate-900/40 text-slate-300";
                      
                      if (isSelected) {
                        if (quizSubmitted) {
                          btnStyle = isCorrect 
                            ? "bg-emerald-500/10 border-emerald-500 text-emerald-400" 
                            : "bg-red-500/10 border-red-500 text-red-400";
                        } else {
                          btnStyle = "bg-emerald-500/15 border-emerald-500 text-emerald-400 font-semibold";
                        }
                      } else if (quizSubmitted && isCorrect) {
                        // Highlight correct answer if wrong answer was submitted
                        btnStyle = "bg-emerald-500/10 border-emerald-500 text-emerald-400";
                      }

                      return (
                        <button
                          key={idx}
                          onClick={() => handleAnswerSelect(idx)}
                          disabled={quizSubmitted}
                          className={`w-full p-3.5 rounded-xl border text-left text-xs flex justify-between items-center ${btnStyle} cursor-pointer`}
                        >
                          <span>{option}</span>
                          {quizSubmitted && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                          {quizSubmitted && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-red-400" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Submission and Explanations */}
                  {quizSubmitted && (
                    <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl text-xs text-slate-400 space-y-1">
                      <p className="font-bold text-slate-300">Explanation:</p>
                      <p>{lesson.quiz[currentQuestion].explanation}</p>
                    </div>
                  )}

                  <div className="pt-2">
                    {!quizSubmitted ? (
                      <button
                        onClick={handleAnswerSubmit}
                        disabled={selectedAnswer === null}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-bold text-xs rounded-xl cursor-pointer"
                      >
                        Submit Answer
                      </button>
                    ) : (
                      <button
                        onClick={handleNextQuestion}
                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                      >
                        {currentQuestion + 1 === lesson.quiz.length ? 'Finish Quiz' : 'Next Question'}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                /* QUIZ COMPLETED SCREEN */
                <div className="rounded-2xl p-6 glass-card text-center space-y-5">
                  <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                    <Award className="w-8 h-8" />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-slate-100">Quiz Completed!</h3>
                    <p className="text-xs text-slate-500">You completed practice session for "{lesson.title}"</p>
                  </div>

                  <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 max-w-xs mx-auto">
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-extrabold">Final Score</p>
                    <p className="text-3xl font-black text-emerald-400 mt-1">{score} / {lesson.quiz.length}</p>
                    <p className="text-xs text-slate-300 mt-1 font-semibold">
                      {score === lesson.quiz.length ? 'Perfect Score!' : 'Keep Practicing!'}
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={resetQuiz}
                      className="flex-1 py-2.5 bg-slate-900 border border-slate-800 text-slate-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Retake Quiz
                    </button>
                    <button
                      onClick={() => {
                        setQuizMode(false);
                        setCompleted(false);
                      }}
                      className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                    >
                      Read Lesson again
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
export default Learn;
