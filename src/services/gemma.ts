// ============================================================================
// Service wrapper delegating all calls to shared aiClient.ts
// Preserves all custom prompts, return types, interfaces and functions
// ============================================================================
import * as aiClient from './aiClient';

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

export function setGemmaServerUrl(url: string) {
  aiClient.setGemmaServerUrl(url);
}

export function getGemmaServerUrl(): string {
  return aiClient.getGemmaServerUrl();
}

/**
 * Health check to verify if llama.cpp server is reachable
 */
export async function checkGemmaHealth(): Promise<{ isOnline: boolean; modelName: string }> {
  return aiClient.checkGemmaHealth();
}

/**
 * Wrapper for translation using the shared client
 */
export async function translateText(
  text: string,
  sourceLang: string,
  targetLang: string,
  signal?: AbortSignal
): Promise<TranslationResponse> {
  const systemPrompt = `Translate from ${sourceLang} to ${targetLang}. Return ONLY valid JSON: {"translation":"...","pronunciation":"phonetic guide","literal_meaning":"brief breakdown"}`;
  const userPrompt = `Translate: "${text}"`;

  return aiClient.generate(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    {
      temperature: 0.1,
      max_tokens: 256,
      response_format: { type: 'json_object' },
      signal
    }
  );
}

/**
 * Wrapper for language tutor using the shared client
 */
export async function teachLanguage(
  language: string,
  level: string,
  topic: string,
  signal?: AbortSignal
): Promise<LessonResponse> {
  const systemPrompt = `You are a language teacher. Teach ${language} at ${level} level. Return ONLY valid JSON:
{"title":"short title","explanation":"concept explanation (max 60 words)","vocabulary":[{"word":"...","translation":"...","pronunciation":"..."}],"examples":[{"phrase":"...","translation":"...","pronunciation":"..."}],"quiz":[{"question":"...","options":["A","B","C","D"],"answerIndex":0,"explanation":"..."}]}
Generate exactly 2 vocabulary words, 1 example sentence, and 1 quiz question. Keep everything brief.`;
  const userPrompt = `Lesson about: ${topic}`;

  return aiClient.generate(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    {
      temperature: 0.3,
      max_tokens: 256,
      response_format: { type: 'json_object' },
      signal
    }
  );
}

/**
 * Wrapper for emergency phrase generation using the shared client
 */
export async function generateEmergencyPhrase(
  situation: string,
  targetLang: string,
  signal?: AbortSignal
): Promise<EmergencyResponse> {
  const systemPrompt = `Emergency translator to ${targetLang}. Return ONLY valid JSON: {"phrase":"English phrase","translation":"translated","pronunciation":"phonetic","instructions":["step 1","step 2"]}. Max 2 instructions.`;
  const userPrompt = `Emergency: "${situation}"`;

  return aiClient.generate(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    {
      temperature: 0.1,
      max_tokens: 256,
      response_format: { type: 'json_object' },
      signal
    }
  );
}

/**
 * Wrapper for cultural guide using the shared client
 */
export async function generateCultureGuide(
  country: string,
  signal?: AbortSignal
): Promise<CultureResponse> {
  const systemPrompt = `Cultural guide for ${country}. Keep TOTAL response under 300 words. Return ONLY valid JSON: {"greetings":"1-2 sentences","customs":"1-2 sentences","tipping":"1-2 sentences","gestures":"1-2 sentences","taboos":"1-2 sentences"}`;
  const userPrompt = `Guide for: ${country}`;

  return aiClient.generate(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    {
      temperature: 0.3,
      max_tokens: 256,
      response_format: { type: 'json_object' },
      signal
    }
  );
}

/**
 * Wrapper for streaming chat using the shared client
 */
export async function streamChat(
  messages: { role: string; content: string }[],
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (err: any) => void,
  signal?: AbortSignal
): Promise<void> {
  const systemMessage = {
    role: 'system',
    content: 'You are PocketWorld, an expert offline travel and campus assistant. Keep answers concise and under 150 words.'
  };

  return aiClient.stream(
    [systemMessage, ...messages],
    onChunk,
    onDone,
    onError,
    signal
  );
}
