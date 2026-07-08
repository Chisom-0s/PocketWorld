// Service to interact with local llama.cpp server running Gemma 4

export interface ConnectionStatus {
  isOnline: boolean;
  modelName: string;
  checking: boolean;
}

export interface TranslationResponse {
  translation: string;
  pronunciation: string;
  literal_meaning: string;
}

export interface LessonResponse {
  title: string;
  explanation: string;
  vocabulary: { word: string; translation: string; pronunciation: string }[];
  examples: { phrase: string; translation: string; pronunciation: string }[];
  quiz: { question: string; options: string[]; answerIndex: number; explanation: string }[];
}

export interface EmergencyResponse {
  phrase: string;
  translation: string;
  pronunciation: string;
  instructions: string[];
}

export interface CultureResponse {
  greetings: string;
  customs: string;
  tipping: string;
  gestures: string;
  taboos: string;
}

let serverUrl = 'http://127.0.0.1:8080';

export function setGemmaServerUrl(url: string) {
  serverUrl = url.replace(/\/$/, ''); // strip trailing slash
}

export function getGemmaServerUrl(): string {
  return serverUrl;
}

// Health check to verify if llama.cpp server is reachable
export async function checkGemmaHealth(): Promise<{ isOnline: boolean; modelName: string }> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000); // 2 second quick check

    const response = await fetch(`${serverUrl}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    if (response.ok) {
      const data = await response.json();
      // llama.cpp health endpoint might return status: "ok" or slots info
      return { 
        isOnline: true, 
        modelName: data.model || 'Gemma 4 (Local)' 
      };
    }
  } catch (e) {
    // Try v1/models as a fallback check
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const response = await fetch(`${serverUrl}/v1/models`, {
        method: 'GET',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (response.ok) {
        const data = await response.json();
        const model = data.data?.[0]?.id || 'Gemma 4 (Local)';
        return { isOnline: true, modelName: model };
      }
    } catch (err) {
      // Ignored, server is offline
    }
  }
  return { isOnline: false, modelName: '' };
}

// Generic completion request with JSON constraint
async function getJsonCompletion<T>(systemPrompt: string, userPrompt: string, retries = 2): Promise<T> {
  let attempt = 0;
  while (attempt <= retries) {
    try {
      const response = await fetch(`${serverUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.1, // Low temp for rigid structure matching
          response_format: { type: 'json_object' } // enforce JSON from llama.cpp
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      const text = result.choices?.[0]?.message?.content || '';
      
      // Parse the JSON content
      const parsedData = JSON.parse(text) as T;
      return parsedData;
    } catch (error) {
      attempt++;
      console.warn(`Gemma JSON request attempt ${attempt} failed.`, error);
      if (attempt > retries) {
        throw error;
      }
      // Wait briefly before retry
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  throw new Error("Failed to get JSON completion from Gemma server");
}

// --- TRANSLATOR API ---
export async function translateText(
  text: string,
  sourceLang: string,
  targetLang: string
): Promise<TranslationResponse> {
  const systemPrompt = `You are an expert multilingual translator.
Translate from: ${sourceLang}
To: ${targetLang}
You MUST return ONLY a valid JSON object. Do not include any other markdown formatting outside of the JSON block.
JSON structure:
{
  "translation": "The direct translation",
  "pronunciation": "Phonetic guide for English speakers",
  "literal_meaning": "A brief breakdown or literal translation"
}`;

  const userPrompt = `Translate the following text: "${text}"`;
  
  return getJsonCompletion<TranslationResponse>(systemPrompt, userPrompt);
}

// --- LANGUAGE TEACHER API ---
export async function teachLanguage(
  language: string,
  level: string,
  topic: string
): Promise<LessonResponse> {
  const systemPrompt = `You are a world-class language teacher.
Teach target language: ${language}
Level: ${level}
You MUST return ONLY a valid JSON object. Do not include any other text or markdown formatting.
JSON structure:
{
  "title": "A short engaging lesson title",
  "explanation": "A concise grammar/vocab concept explanation (max 100 words)",
  "vocabulary": [
    { "word": "Target word/phrase", "translation": "English translation", "pronunciation": "Phonetic guide" }
  ],
  "examples": [
    { "phrase": "Useful full sentence in target language", "translation": "English translation", "pronunciation": "Phonetic guide" }
  ],
  "quiz": [
    {
      "question": "A multiple choice quiz question testing this lesson",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answerIndex": 0,
      "explanation": "Why Option A is correct"
    }
  ]
}
Generate exactly 4 vocabulary words, 3 sentence examples, and 3 quiz questions.`;

  const userPrompt = `Create a lesson about: ${topic}`;
  
  return getJsonCompletion<LessonResponse>(systemPrompt, userPrompt);
}

// --- EMERGENCY MODE API ---
export async function generateEmergencyPhrase(
  situation: string,
  targetLang: string
): Promise<EmergencyResponse> {
  const systemPrompt = `You are an emergency crisis translator.
Translate the requested emergency query to: ${targetLang}.
You MUST return ONLY a valid JSON object. Do not include any other text.
JSON structure:
{
  "phrase": "The original situation/phrase in English",
  "translation": "The translated warning or plea for help",
  "pronunciation": "Clear phonetic guide for English speakers",
  "instructions": [
    "Important local safety action steps for this situation (max 3 items)"
  ]
}`;

  const userPrompt = `Situation: "${situation}"`;

  return getJsonCompletion<EmergencyResponse>(systemPrompt, userPrompt);
}

// --- CULTURAL GUIDE API ---
export async function generateCultureGuide(
  country: string
): Promise<CultureResponse> {
  const systemPrompt = `You are an expert cultural travel guide.
Provide cultural advice for: ${country}.
You MUST return ONLY a valid JSON object. Do not include any other text.
JSON structure:
{
  "greetings": "How to greet people politely",
  "customs": "Crucial daily customs (dining, social)",
  "tipping": "Specific rules for tipping",
  "gestures": "Gestures to use or dangerous ones to avoid",
  "taboos": "Major social taboos to prevent offending locals"
}`;

  const userPrompt = `Provide a guide for: ${country}`;

  return getJsonCompletion<CultureResponse>(systemPrompt, userPrompt);
}

// --- GENERAL AI CHAT (STREAMING) ---
export async function streamChat(
  messages: { role: string; content: string }[],
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (err: any) => void
): Promise<AbortController> {
  const controller = new AbortController();

  try {
    const response = await fetch(`${serverUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        messages: [
          { role: 'system', content: 'You are PocketWorld, an expert offline travel assistant. Keep answers concise, actionable, and focus on travel, language, culture, and survival.' },
          ...messages
        ],
        temperature: 0.7,
        stream: true
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    if (!response.body) {
      throw new Error('No response body for streaming');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      
      // Keep the last incomplete line in the buffer
      buffer = lines.pop() || '';

      for (const line of lines) {
        const cleanedLine = line.trim();
        if (!cleanedLine) continue;

        if (cleanedLine === 'data: [DONE]') {
          onDone();
          return controller;
        }

        if (cleanedLine.startsWith('data: ')) {
          try {
            const dataStr = cleanedLine.slice(6);
            if (dataStr.trim() === '[DONE]') {
              onDone();
              return controller;
            }
            const parsed = JSON.parse(dataStr);
            const content = parsed.choices?.[0]?.delta?.content || '';
            if (content) {
              onChunk(content);
            }
          } catch (e) {
            // Ignore parse errors on partial chunks
          }
        }
      }
    }
  } catch (error: any) {
    if (error.name === 'AbortError') {
      onDone(); // Stream was cancelled cleanly
    } else {
      onError(error);
    }
  }

  return controller;
}
