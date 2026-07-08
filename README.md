# PocketWorld
> **"Your Entire World, Offline."**
> A flagship offline-first travel companion and multilingual AI tutor powered by Google Gemma 4.

[![Google Gemma](https://img.shields.io/badge/Google-Gemma%204-blue.svg)](https://ai.google.dev/gemma)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![Offline First](https://img.shields.io/badge/Offline--First-IndexedDB-sky.svg)](https://w3c.github.io/IndexedDB/)

---

## 🌟 Project Overview

**PocketWorld** is a premium, offline-first travel companion, language assistant, and cultural guide built for the **Google Gemma Hackathon**. Designed around extreme survival and communication scenarios, PocketWorld allows humanitarian workers, travelers, and low-connectivity communities to navigate any city, communicate across language barriers, study new languages, and handle emergencies without needing cellular data or an internet connection.

PocketWorld integrates a local **Gemma 4** model via a local `llama.cpp` server with interactive mapping, translation history, and structured lessons, saving everything in a local **IndexedDB** instance.

---

## 🚀 Key Features

PocketWorld brings together 8 core modules into a mobile-first traveler interface:

1. **AI Translator**: Text and face-to-face split conversation translations with local speech synthesis.
2. **AI Language Tutor**: Beginner & Intermediate language courses, vocabulary builders, and interactive grading quizzes.
3. **Offline Maps**: Cache-on-the-fly OpenStreetMap tiles using Leaflet, complete with a manual viewport Map Downloader, travel notes, and routing.
4. **Emergency Assistant**: Large red touch targets that output critical crisis phrases, pronunciations, and safety check lists instantly via offline dictionaries.
5. **Survival Phrasebook**: Categorized common travel phrases with offline audio pronunciation.
6. **Cultural Dossier**: Insight guides on local customs, tipping rules, gestures, and taboos.
7. **Offline AI Chat**: Stream conversations directly with local Gemma for travel planning or cultural queries.
8. **Guided Demo Mode**: Walkthrough scenario of a Nigerian student landing in Paris with no internet.

---

## 🏗️ Architecture

PocketWorld utilizes a decoupled, offline-first client architecture:

```
┌─────────────────────────────────────────────────────────┐
│                    React Web App                        │
│ (Vite, TypeScript, TailwindCSS, Lucide, Framer Motion)  │
└───────────┬───────────────────────────────┬─────────────┘
            │                               │
┌───────────▼───────────┐       ┌───────────▼─────────────┐
│    db.ts Service      │       │    gemma.ts Service     │
│ (IndexedDB Cache Store)│       │ (llama.cpp Local Client)│
└───────────┬───────────┘       └───────────┬─────────────┘
            │                               │
┌───────────▼───────────┐       ┌───────────▼─────────────┐
│  - Map Tile Blobs     │       │ Local http://127.0.0.1  │
│  - Translation History│       │ :8080/v1/chat           │
│  - Chat Sessions      │       │ (OpenAI-compatible SSE) │
│  - ICE / Settings     │       │   [Gemma-4-E2B-it]      │
└───────────────────────┘       └─────────────────────────┘
```

- **Storage**: Native IndexedDB. Map tiles downloaded from OpenStreetMap are saved as raw Blobs in `map_tiles` store, and loaded dynamically.
- **Local Inference**: Llama.cpp exposes an HTTP REST API server on `localhost:8080`.
- **Text-To-Speech**: HTML5 Web Speech Synthesis API, which converts text to audio completely offline.

---

## 🛠️ Setup Instructions

### Prerequisites
- Node.js (v18+)
- npm

### 1. Run the Local Gemma Server
You need `llama-server.exe` (or `llama-server` on Unix/macOS) and the Gemma GGUF model:

1. Place the `gemma-4-E2B-it-Q4_K_M.gguf` inside the `Models` directory.
2. Start the local server in your command prompt:
   ```bash
   .\llama-server.exe -m ".\Models\gemma-4-E2B-it-Q4_K_M.gguf" -c 2048 --port 8080 --host 127.0.0.1
   ```
3. Verify the server is running by opening `http://127.0.0.1:8080` in your web browser.

### 2. Run the React Web App
1. Clone the project and install dependencies:
   ```bash
   npm install
   ```
2. Run the Vite development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` to interact with PocketWorld!

---

## 📖 Guided Demo Scenario (Nigerian Student in Paris)

To showcase all features, we created a simulation showcasing **Tobi**, a Nigerian student landing in Paris:
1. **CDG Airport**: Tobi checks the route to his accommodation using **Offline Maps** (CDG and Hotel bookmarks are preloaded).
2. **Transit Ticket**: Tobi asks the station agent how to buy a metro ticket by translating "Where is the train station?" to French.
3. **Dining**: Tobi has a peanut allergy. He checks the **Survival Phrasebook** under Food to show the waiter: "J'ai une allergie alimentaire" (I have a food allergy).
4. **Emergency**: Tobi wakes up feeling ill and uses **Emergency Mode** to locate the nearest hospital and speak the French translation "J'ai besoin d'un médecin".

*Trigger the guided tour in the app: Go to **More → Paris Demo** and click **Launch Guided Simulation Tour**.*

---

## 🔮 Future Roadmap
- **Offline Speech-To-Text (Whisper.cpp)**: Allow voice translation.
- **Compacted Map Vector Tiles**: Shift from raster tiles to Mapbox/MapLibre vector tiles for smaller downloads.
- **Multilingual TTS Voices**: Bundle offline language synthesizers.

---

## 📄 License
MIT License - Copyright (c) 2026.
