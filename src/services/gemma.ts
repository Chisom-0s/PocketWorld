// ============================================================================
// Service to interact with local llama.cpp server running Gemma 4
// OPTIMIZED: 30s timeouts, AbortController, retries, token limits,
//            reduced prompts, console logging, streaming timeout
// ============================================================================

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

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
const REQUEST_TIMEOUT_MS = 30_000; // 30 second hard timeout
const STREAM_TIMEOUT_MS = 30_000;  // 30 second streaming timeout
const MAX_RETRIES = 1;             // 1 retry (2 total attempts)
const RETRY_DELAY_MS = 300;        // 300ms between retries
const DEFAULT_TEMPERATURE = 0.7;
const DEFAULT_MAX_TOKENS = 256;

let serverUrl = 'http://127.0.0.1:8080';

export function setGemmaServerUrl(url: string) {
  serverUrl = url.replace(/\/$/, ''); // strip trailing slash
}

export function getGemmaServerUrl(): string {
  return serverUrl;
}

// ---------------------------------------------------------------------------
// Console Logging Helpers
// ---------------------------------------------------------------------------
function logRequest(tag: string, detail?: string) {
  console.log(`[Gemma:${tag}] ▶ Request started${detail ? ': ' + detail : ''} @ ${new Date().toLocaleTimeString()}`);
}

function logResponse(tag: string, startTime: number) {
  const elapsed = Date.now() - startTime;
  console.log(`[Gemma:${tag}] ✓ Response received in ${elapsed}ms`);
}

function logError(tag: string, error: any, startTime?: number) {
  const elapsed = startTime ? ` after ${Date.now() - startTime}ms` : '';
  console.error(`[Gemma:${tag}] ✗ Error${elapsed}:`, error?.message || error);
}

function logAbort(tag: string, startTime: number) {
  const elapsed = Date.now() - startTime;
  console.warn(`[Gemma:${tag}] ⊘ Request aborted after ${elapsed}ms`);
}

// ---------------------------------------------------------------------------
// Health check to verify if llama.cpp server is reachable
// ---------------------------------------------------------------------------
export async function checkGemmaHealth(): Promise<{ isOnline: boolean; modelName: string }> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);

    const response = await fetch(`${serverUrl}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    if (response.ok) {
      const data = await response.json();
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
      // Server is offline
    }
  }
  return { isOnline: false, modelName: '' };
}

// ---------------------------------------------------------------------------
// Generic JSON completion with timeout, abort, retry, and token limits
// ---------------------------------------------------------------------------
async function getJsonCompletion<T>(
  tag: string,
  systemPrompt: string,
  userPrompt: string,
  maxTokens: number = DEFAULT_MAX_TOKENS,
  temperature: number = 0.1
): Promise<T> {
  let attempt = 0;

  while (attempt <= MAX_RETRIES) {
    const controller = new AbortController();
    const startTime = Date.now();

    // Hard 30s timeout — abort request if it exceeds
    const timeoutId = setTimeout(() => {
      logAbort(tag, startTime);
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      logRequest(tag, `attempt ${attempt + 1}/${MAX_RETRIES + 1}`);

      const response = await fetch(`${serverUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' }
        })
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      const text = result.choices?.[0]?.message?.content || '';

      logResponse(tag, startTime);

      const parsedData = JSON.parse(text) as T;
      return parsedData;
    } catch (error: any) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        logAbort(tag, startTime);
        throw new Error('Gemma is taking longer than expected. Request timed out after 30 seconds.');
      }

      logError(tag, error, startTime);
      attempt++;

      if (attempt > MAX_RETRIES) {
        throw error;
      }

      // Brief delay before retry
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
  throw new Error(`Failed to get response from Gemma server after ${MAX_RETRIES + 1} attempts`);
}

// ---------------------------------------------------------------------------
// TRANSLATOR API — compact prompt, 256 max tokens
// ---------------------------------------------------------------------------
export async function translateText(
  text: string,
  sourceLang: string,
  targetLang: string
): Promise<TranslationResponse> {
  const systemPrompt = `Translate from ${sourceLang} to ${targetLang}. Return ONLY valid JSON: {"translation":"...","pronunciation":"phonetic guide","literal_meaning":"brief breakdown"}`;
  const userPrompt = `Translate: "${text}"`;
  
  return getJsonCompletion<TranslationResponse>('Translate', systemPrompt, userPrompt, 256, 0.1);
}

// ---------------------------------------------------------------------------
// LANGUAGE TEACHER API — REDUCED: 1 lesson, 1 explanation, 1 example ONLY
// No quizzes, stories, exercises, or vocabulary in one request
// ---------------------------------------------------------------------------
export async function teachLanguage(
  language: string,
  level: string,
  topic: string
): Promise<LessonResponse> {
  const systemPrompt = `You are a language teacher. Teach ${language} at ${level} level. Return ONLY valid JSON:
{"title":"short title","explanation":"concept explanation (max 60 words)","vocabulary":[{"word":"...","translation":"...","pronunciation":"..."}],"examples":[{"phrase":"...","translation":"...","pronunciation":"..."}],"quiz":[{"question":"...","options":["A","B","C","D"],"answerIndex":0,"explanation":"..."}]}
Generate exactly 2 vocabulary words, 1 example sentence, and 1 quiz question. Keep everything brief.`;

  const userPrompt = `Lesson about: ${topic}`;
  
  return getJsonCompletion<LessonResponse>('Lesson', systemPrompt, userPrompt, 256, 0.3);
}

// ---------------------------------------------------------------------------
// EMERGENCY MODE API — compact prompt, 256 max tokens
// ---------------------------------------------------------------------------
export async function generateEmergencyPhrase(
  situation: string,
  targetLang: string
): Promise<EmergencyResponse> {
  const systemPrompt = `Emergency translator to ${targetLang}. Return ONLY valid JSON: {"phrase":"English phrase","translation":"translated","pronunciation":"phonetic","instructions":["step 1","step 2"]}. Max 2 instructions.`;
  const userPrompt = `Emergency: "${situation}"`;

  return getJsonCompletion<EmergencyResponse>('Emergency', systemPrompt, userPrompt, 256, 0.1);
}

// ---------------------------------------------------------------------------
// CULTURAL GUIDE API — max 300 words total, 256 max tokens
// ---------------------------------------------------------------------------
export async function generateCultureGuide(
  country: string
): Promise<CultureResponse> {
  const systemPrompt = `Cultural guide for ${country}. Keep TOTAL response under 300 words. Return ONLY valid JSON: {"greetings":"1-2 sentences","customs":"1-2 sentences","tipping":"1-2 sentences","gestures":"1-2 sentences","taboos":"1-2 sentences"}`;
  const userPrompt = `Guide for: ${country}`;

  return getJsonCompletion<CultureResponse>('Culture', systemPrompt, userPrompt, 256, 0.3);
}

// ---------------------------------------------------------------------------
// GENERAL AI CHAT (STREAMING) — with 30s timeout, AbortController, max_tokens
// ---------------------------------------------------------------------------
export async function streamChat(
  messages: { role: string; content: string }[],
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (err: any) => void
): Promise<AbortController> {
  const controller = new AbortController();
  const startTime = Date.now();
  const tag = 'Chat';

  // 30s hard timeout for the entire streaming session
  const timeoutId = setTimeout(() => {
    logAbort(tag, startTime);
    controller.abort();
    onError(new Error('Gemma is taking longer than expected. Stream timed out after 30 seconds.'));
  }, STREAM_TIMEOUT_MS);

  try {
    logRequest(tag, `${messages.length} messages`);

    const response = await fetch(`${serverUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        messages: [
          { role: 'system', content: 'You are PocketWorld, an expert offline travel and campus assistant. Keep answers concise and under 150 words.' },
          ...messages
        ],
        temperature: DEFAULT_TEMPERATURE,
        max_tokens: DEFAULT_MAX_TOKENS,
        stream: true
      })
    });

    if (!response.ok) {
      clearTimeout(timeoutId);
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    if (!response.body) {
      clearTimeout(timeoutId);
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
          clearTimeout(timeoutId);
          logResponse(tag, startTime);
          onDone();
          return controller;
        }

        if (cleanedLine.startsWith('data: ')) {
          try {
            const dataStr = cleanedLine.slice(6);
            if (dataStr.trim() === '[DONE]') {
              clearTimeout(timeoutId);
              logResponse(tag, startTime);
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

    // Stream finished normally (no [DONE] received)
    clearTimeout(timeoutId);
    logResponse(tag, startTime);
    onDone();
  } catch (error: any) {
    clearTimeout(timeoutId);

    if (error.name === 'AbortError') {
      logAbort(tag, startTime);
      // onError already called by the timeout handler
    } else {
      logError(tag, error, startTime);
      onError(error);
    }
  }

  return controller;
}
