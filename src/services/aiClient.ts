// ============================================================================
// Shared AI Client for PocketWorld (Gemma Local Integration)
// The ONLY entry point for requests to llama-server.exe
// ============================================================================

export interface GenerateOptions {
  temperature?: number;
  max_tokens?: number;
  response_format?: { type: 'json_object' };
  signal?: AbortSignal;
}

const DEFAULT_TIMEOUT_MS = 180_000; // 3 minutes timeout minimum
const MAX_RETRIES = 1;
const RETRY_DELAY_MS = 300;

let serverUrl = 'http://127.0.0.1:8080';

export function setGemmaServerUrl(url: string) {
  serverUrl = url.replace(/\/$/, '');
}

export function getGemmaServerUrl(): string {
  return serverUrl;
}

/**
 * Console logging helper
 */
function logTelemetry(tag: string, event: string, elapsedMs?: number, extra?: any) {
  const time = new Date().toLocaleTimeString();
  const duration = elapsedMs !== undefined ? ` in ${elapsedMs}ms` : '';
  const detail = extra ? ` | ${JSON.stringify(extra)}` : '';
  console.log(`[aiClient:${tag}] ${event}${duration}${detail} @ ${time}`);
}

/**
 * Robust parser supporting formats A, B, C, D
 */
export function parseGemmaResponse(data: any): string {
  if (!data) {
    throw new Error("Unexpected response from Gemma.");
  }

  // Format B: choices[0].text
  if (data.choices?.[0]?.text !== undefined && data.choices[0].text !== null) {
    return data.choices[0].text;
  }

  // Format C: choices[0].message.content[0].text (nested text array format)
  if (Array.isArray(data.choices?.[0]?.message?.content)) {
    const firstContent = data.choices[0].message.content[0];
    if (firstContent && typeof firstContent === 'object' && firstContent.text !== undefined) {
      return firstContent.text;
    }
  }

  // Format A & D: choices[0].message.content
  // Reasoning content is ignored unless explicitly needed (Extra fields in choice/message won't crash)
  if (typeof data.choices?.[0]?.message?.content === 'string') {
    return data.choices[0].message.content;
  }

  throw new Error("Unexpected response from Gemma.");
}

/**
 * Maps catch blocks to the specific error messages required
 */
export function mapAIError(error: any): Error {
  const msg = error?.message || '';
  const name = error?.name || '';

  if (name === 'AbortError' || msg.includes('aborted') || msg.includes('timeout')) {
    return new Error("Gemma is generating a response locally…");
  }

  if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('TypeError')) {
    return new Error("Local AI server is offline.");
  }

  if (msg.includes('Unexpected response') || msg.includes('JSON')) {
    return new Error("Unexpected response from Gemma.");
  }

  if (msg.includes('model not loaded') || msg.includes('not loaded') || msg.includes('503') || msg.includes('slot not ready')) {
    return new Error("Gemma model is not loaded.");
  }

  return error instanceof Error ? error : new Error(msg || "Unexpected response from Gemma.");
}

/**
 * Centralized non-streaming JSON/Text completions
 */
export async function generate(
  messages: { role: string; content: string }[],
  options: GenerateOptions = {}
): Promise<any> {
  let attempt = 0;
  const tag = 'Generate';

  while (attempt <= MAX_RETRIES) {
    const startTime = Date.now();
    const controller = new AbortController();
    
    // Link options.signal to our controller so caller can abort manually
    const onAbort = () => controller.abort();
    if (options.signal) {
      options.signal.addEventListener('abort', onAbort);
    }

    const timeoutId = setTimeout(() => {
      logTelemetry(tag, 'Timeout occurred (180s limit)', Date.now() - startTime);
      controller.abort();
    }, DEFAULT_TIMEOUT_MS);

    try {
      logTelemetry(tag, `Start attempt ${attempt + 1}/${MAX_RETRIES + 1}`, undefined, { messagesCount: messages.length });

      const response = await fetch(`${serverUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages,
          temperature: options.temperature ?? 0.7,
          max_tokens: options.max_tokens ?? 256,
          response_format: options.response_format
        })
      });

      clearTimeout(timeoutId);
      if (options.signal) {
        options.signal.removeEventListener('abort', onAbort);
      }

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        if (response.status === 503 || response.status === 500 || errText.toLowerCase().includes('not loaded')) {
          throw new Error("Gemma model is not loaded.");
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      const rawText = parseGemmaResponse(result);

      // If JSON format was requested, make sure it is valid JSON
      if (options.response_format?.type === 'json_object') {
        try {
          const parsed = JSON.parse(rawText);
          logTelemetry(tag, 'Success (JSON validated)', Date.now() - startTime);
          return parsed;
        } catch {
          throw new Error("Unexpected response from Gemma.");
        }
      }

      logTelemetry(tag, 'Success (Text)', Date.now() - startTime);
      return rawText;
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (options.signal) {
        options.signal.removeEventListener('abort', onAbort);
      }

      if (err.name === 'AbortError') {
        if (options.signal?.aborted) {
          logTelemetry(tag, 'Aborted manually by user', Date.now() - startTime);
          throw new Error("Gemma is generating a response locally…"); // manual cancel throws local generation message
        } else {
          logTelemetry(tag, 'Aborted by 180s timeout', Date.now() - startTime);
          throw new Error("Gemma is generating a response locally…");
        }
      }

      logTelemetry(tag, `Attempt failed: ${err.message}`, Date.now() - startTime);
      
      const mappedErr = mapAIError(err);
      
      // If server is offline or model not loaded, retry won't help immediately, so throw
      if (mappedErr.message === "Local AI server is offline." || mappedErr.message === "Gemma model is not loaded.") {
        throw mappedErr;
      }

      attempt++;
      if (attempt > MAX_RETRIES) {
        throw mappedErr;
      }

      await new Promise(r => setTimeout(r, RETRY_DELAY_MS));
    }
  }

  throw new Error("Unexpected response from Gemma.");
}

/**
 * Centralized streaming completions for chat modes
 */
export async function stream(
  messages: { role: string; content: string }[],
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (err: any) => void,
  signal?: AbortSignal
): Promise<void> {
  const tag = 'Stream';
  const startTime = Date.now();
  const controller = new AbortController();

  const onAbort = () => controller.abort();
  if (signal) {
    signal.addEventListener('abort', onAbort);
  }

  const timeoutId = setTimeout(() => {
    logTelemetry(tag, 'Timeout occurred (180s limit)', Date.now() - startTime);
    controller.abort();
    onError(new Error("Gemma is generating a response locally…"));
  }, DEFAULT_TIMEOUT_MS);

  try {
    logTelemetry(tag, 'Start streaming', undefined, { messagesCount: messages.length });

    const response = await fetch(`${serverUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        messages,
        temperature: 0.7,
        max_tokens: 256,
        stream: true
      })
    });

    if (!response.ok) {
      clearTimeout(timeoutId);
      if (signal) signal.removeEventListener('abort', onAbort);

      const errText = await response.text().catch(() => '');
      if (response.status === 503 || response.status === 500 || errText.toLowerCase().includes('not loaded')) {
        throw new Error("Gemma model is not loaded.");
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    if (!response.body) {
      clearTimeout(timeoutId);
      if (signal) signal.removeEventListener('abort', onAbort);
      throw new Error("Unexpected response from Gemma.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const cleanedLine = line.trim();
        if (!cleanedLine) continue;

        if (cleanedLine === 'data: [DONE]') {
          clearTimeout(timeoutId);
          if (signal) signal.removeEventListener('abort', onAbort);
          logTelemetry(tag, 'Success (Streaming DONE)', Date.now() - startTime);
          onDone();
          return;
        }

        if (cleanedLine.startsWith('data: ')) {
          try {
            const dataStr = cleanedLine.slice(6);
            if (dataStr.trim() === '[DONE]') {
              clearTimeout(timeoutId);
              if (signal) signal.removeEventListener('abort', onAbort);
              logTelemetry(tag, 'Success (Streaming DONE)', Date.now() - startTime);
              onDone();
              return;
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

    clearTimeout(timeoutId);
    if (signal) signal.removeEventListener('abort', onAbort);
    logTelemetry(tag, 'Success (Stream finished)', Date.now() - startTime);
    onDone();
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (signal) signal.removeEventListener('abort', onAbort);

    if (err.name === 'AbortError') {
      if (signal?.aborted) {
        logTelemetry(tag, 'Streaming aborted manually by user', Date.now() - startTime);
        onError(new Error("Gemma is generating a response locally…"));
      } else {
        logTelemetry(tag, 'Streaming aborted by 180s timeout', Date.now() - startTime);
        onError(new Error("Gemma is generating a response locally…"));
      }
    } else {
      logTelemetry(tag, `Streaming error: ${err.message}`, Date.now() - startTime);
      onError(mapAIError(err));
    }
  }
}
