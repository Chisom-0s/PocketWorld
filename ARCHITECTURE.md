# Architectural Design - PocketWorld

This document details the software architecture, data structures, and local AI prompt designs for **PocketWorld**.

---

## 💾 Storage Architecture (Offline-First)

PocketWorld works completely offline by decoupling remote network requests and routing all assets through a local SQLite-like IndexedDB storage engine.

```
       [ User Request Map / Translate ]
                     │
         ┌───────────▼───────────┐
         │   IndexedDB Query     │
         └───────────┬───────────┘
                     │
             ┌───────┴───────┐
      (Found)│               │(Not Found)
             ▼               ▼
      [ Load from DB ]  [ Network / AI Query ]
                             │
                             ▼
                      [ Save to DB ]
                             │
                             ▼
                      [ Display to UI ]
```

### IndexedDB Stores

We open a local database `PocketWorldDB` (version 1) using native HTML5 IndexedDB API. It exposes 5 object stores:

#### 1. `translations`
Stores translation history records:
- `id` (Key, Auto-increment number)
- `sourceText` (string)
- `sourceLang` (string)
- `targetLang` (string)
- `translatedText` (string)
- `pronunciation` (string)
- `literalMeaning` (string)
- `isFavorite` (boolean)
- `timestamp` (number)

#### 2. `places`
Stores bookmarked locations, coordinates, and notes:
- `id` (Key, string representation of name)
- `name` (string)
- `lat` (number)
- `lng` (number)
- `notes` (string)
- `category` (string: Transit | Hotel | Dining | Sightseeing | Medical)
- `isFavorite` (boolean)
- `timestamp` (number)

#### 3. `map_tiles`
Stores offline binary map tile graphics:
- `key` (Key, string: "zoom/x/y")
- `blob` (Binary Blob of png map tile image)
- `timestamp` (number)

#### 4. `chats`
Stores general AI chat sessions:
- `id` (Key, string timestamp)
- `title` (string)
- `messages` (Array of message objects: `{ role: 'user'|'assistant', content: string, timestamp: number }`)
- `timestamp` (number)

#### 5. `settings`
Stores persistent user preferences:
- `key` (Key, string)
- `value` (any: custom server URLs, ICE contacts)

---

## 🗺️ Offline Maps Tile Caching Engine

Leaflet is configured to load images through a custom `TileLayer` wrapper. 

```typescript
const OfflineTileLayer = L.TileLayer.extend({
  createTile: function(coords, done) {
    const tile = document.createElement('img');
    const tileKey = `${coords.z}/${coords.x}/${coords.y}`;

    // 1. Check local cache
    dbService.getMapTile(tileKey).then((blob) => {
      if (blob) {
        tile.src = URL.createObjectURL(blob);
        done(null, tile);
      } else {
        // 2. Fetch from OSM and cache on success
        fetch(`https://tile.openstreetmap.org/${tileKey}.png`)
          .then(res => res.blob())
          .then(newBlob => {
            dbService.saveMapTile(tileKey, newBlob);
            tile.src = URL.createObjectURL(newBlob);
            done(null, tile);
          });
      }
    });
    return tile;
  }
});
```

---

## 🤖 Gemma Prompt Engineering & JSON Constraints

To feed structured data interfaces (like flashcards or multiple choice quizzes), Gemma 4 completions are constrained to return valid JSON structures using the `response_format: { type: 'json_object' }` setting under a temperature of `0.1`.

### 1. Translator Prompt
- **System**:
  ```
  You are an expert multilingual translator.
  Translate from: {sourceLang}
  To: {targetLang}
  You MUST return ONLY a valid JSON object.
  JSON structure:
  {
    "translation": "direct translation string",
    "pronunciation": "phonetic pronunciation for English speakers",
    "literal_meaning": "literal breakdown translation"
  }
  ```
- **User**: `Translate the following text: "{inputText}"`

### 2. Language Tutor Prompt
- **System**:
  ```
  You are a world-class language teacher.
  Teach target language: {language}
  Level: {level}
  You MUST return ONLY a valid JSON object.
  JSON structure:
  {
    "title": "Lesson title",
    "explanation": "Grammar concept explanation",
    "vocabulary": [{ "word": "word", "translation": "translation", "pronunciation": "guide" }],
    "examples": [{ "phrase": "phrase", "translation": "translation", "pronunciation": "guide" }],
    "quiz": [{ "question": "question", "options": ["A", "B", "C", "D"], "answerIndex": 0, "explanation": "explanation" }]
  }
  ```
- **User**: `Create a lesson about: {topic}`
