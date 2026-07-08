# API Specification - PocketWorld

PocketWorld interfaces with a local `llama.cpp` inference server running Gemma 4. The server runs at:
`http://127.0.0.1:8080`

---

## 🔌 Llama.cpp REST Endpoints

The local server exposes the following endpoints used by PocketWorld:

### 1. Health Status
Verify if the local server is reachable and active.
- **URL**: `/health`
- **Method**: `GET`
- **Response**:
  ```json
  {
    "status": "ok",
    "slots_idle": 1,
    "slots_processing": 0
  }
  ```

---

### 2. OpenAI Compatible Chat Completions
Standard chat endpoint with JSON schema matching constraints.
- **URL**: `/v1/chat/completions`
- **Method**: `POST`
- **Headers**:
  ```http
  Content-Type: application/json
  ```
- **Payload**:
  ```json
  {
    "messages": [
      { "role": "system", "content": "System system instructions..." },
      { "role": "user", "content": "User prompt text..." }
    ],
    "temperature": 0.1,
    "response_format": { "type": "json_object" }
  }
  ```
- **Response**:
  ```json
  {
    "id": "chatcmpl-1725",
    "object": "chat.completion",
    "created": 1720392000,
    "model": "gemma-4-E2B-it",
    "choices": [
      {
        "index": 0,
        "message": {
          "role": "assistant",
          "content": "{\n  \"translation\": \"Bonjour\",\n  \"pronunciation\": \"Bon-zhoor\",\n  \"literal_meaning\": \"Good day\"\n}"
        },
        "finish_reason": "stop"
      }
    ]
  }
  ```

---

### 3. Server-Sent Events Chat Stream (Assistant Chatbot)
Used by the General AI Assistant in the More tab to achieve real-time character output streaming.
- **URL**: `/v1/chat/completions`
- **Method**: `POST`
- **Payload**:
  ```json
  {
    "messages": [
      { "role": "user", "content": "Hello!" }
    ],
    "temperature": 0.7,
    "stream": true
  }
  ```
- **Stream format (Server-Sent Events)**:
  Each line begins with `data: ` followed by a JSON chunk containing token deltas.
  ```http
  data: {"choices":[{"delta":{"content":"Hi"}}]}
  data: {"choices":[{"delta":{"content":" there"}}]}
  data: {"choices":[{"delta":{"content":"!"}}]}
  data: [DONE]
  ```
- **Aborting Streams**: If the user exits the chat mid-generation, PocketWorld calls `AbortController.abort()` to terminate the fetch client stream connection immediately, saving host memory.
