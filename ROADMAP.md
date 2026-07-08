# Future Roadmap - PocketWorld

We plan to expand PocketWorld into a complete, zero-dependency offline survival OS.

---

## 🗺️ Phase 1: High-Density Map Vector Layers (Q3 2026)
- **Vector Tile Sets**: Switch from heavy raster map tiles (images) to compact Vector Tiles (.mbtiles or MapLibre PBF). This decreases map download size by 90%, enabling complete country downloads.
- **Offline POI Geocoding**: Incorporate a compiled SQLite index database of major cities containing restaurants, hospitals, and train coordinates for instant offline POI searches.

## 🔊 Phase 2: Whisper Voice Offline (Q4 2026)
- **Local Speech-to-Text**: Integrate a WASM-compiled `whisper.cpp` model directly into the browser.
- **Hands-Free Translation**: Enable real-time voice recognition for conversation split mode, making translator dialogue fluid.

## 🧠 Phase 3: WebGPU Direct Inference (Q1 2027)
- **In-Browser Models**: Shift model inference from `llama-server.exe` to direct browser execution using WebGPU and `transformers.js` or `ONNX Runtime Web`.
- **Zero-Install Gemma**: Users can open the static page and run Gemma directly inside the browser sandbox, removing the requirement to start local server executables!
