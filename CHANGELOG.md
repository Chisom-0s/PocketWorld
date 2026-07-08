# Changelog

All notable changes to the **PocketWorld** project are documented here.

---

## [1.0.0] - 2026-07-08

### Added
- **Core Navigation**: Mobile-first bottom navigation panel wrapper supporting 6 active routes (Home, Translate, Learn, Maps, Emergency, More).
- **Gemma Service Layer**: Custom interface `gemma.ts` linking to local `llama.cpp` inference servers, handling JSON completion format overrides and SSE chatbot streams.
- **Offline Persistent DB**: Service `db.ts` containing IndexedDB databases for places, tiles, translation logs, chat sessions, and ICE contact configurations.
- **Local Fallback Dictionaries**: Extensive preloaded offline phrase dictionaries, greetings quizzes, and emergency action directives for Spanish and French language sets.
- **Offline Maps (Leaflet)**: Custom caching tile layer subclassing that intercepts OSM tile fetches, retrieves from IndexedDB local cache first, and handles manual viewport coordinate downloads.
- **Emergency Assistant**: Large high-contrast touch keys mapping Hospital, Police, Fire, and Help request generators.
- **Paris guided demo**: Storyboard overlay deck guiding hackathon judges through Tobi's offline survival simulation.
- **Full Markdown Guides**: Extended technical papers (`README.md`, `ARCHITECTURE.md`, `API.md`, `PROMPTS.md`, `ROADMAP.md`, `DEMO_SCRIPT.md`, `JUDGES_PITCH.md`, `PROJECT_STORY.md`, `SETUP.md`).
