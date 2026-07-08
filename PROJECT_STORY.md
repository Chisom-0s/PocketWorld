# Project Story - PocketWorld

## 🚀 The Spark
The inspiration for PocketWorld came from a real experience: landing at an international airport, realizing the airport Wi-Fi login portal was broken, and having no cellular connection. Standing in a long line, unable to translate signs, load a map to find transit, or speak to anyone, the question arose: 
*Why does our modern AI-powered software break the moment we lose internet access?*

For travelers, digital nomads, study-abroad students, and especially humanitarian relief workers in disaster zones, connection is not a luxury—it is a critical safety requirement. We set out to build the ultimate offline travel companion: **PocketWorld**.

---

## 🛠️ The Architecture
We wanted PocketWorld to feel like **Google Maps + Duolingo + ChatGPT + Travel Assistant** combined, running entirely on a standard laptop.

1. **Local AI Engine**: We integrated Google's **Gemma 4** model running locally via `llama.cpp`'s REST server. By configuring low temperature limits and forcing JSON completion returns, we constrained raw model outputs into structured JSON lesson templates, cultural guides, and emergency checklists.
2. **True Offline Maps**: We created a custom Leaflet tile-loading layer that intercepts graphic network requests and queries a local **IndexedDB** database first. When a user pans the map, loaded tiles are saved on-the-fly. We also built a viewport downloader to download entire map regions for later offline use.
3. **Graceful Degraded Fallbacks**: During emergencies, internet latency or model load times cannot get in the way. We compiled an extensive static offline directory containing translations, safety steps, and phrase lists. If Gemma goes offline, the app falls back to these static dictionaries in under 5ms, ensuring critical help is always available.

---

## ✨ The Paris Simulation Demo
To validate PocketWorld in a real-world scenario, we built a Guided Storyteller Tour featuring **Tobi**, a Nigerian student arriving at Paris's CDG Airport. 
Judges can step through Tobi's survival deck directly in the app:
1. Panning and downloading the CDG airport and hotel maps.
2. Generating a translation to speak with a French-only transit clerk.
3. Checking the offline phrasebook to alert a waiter about a food allergy.
4. Using the high-contrast Emergency Mode to request urgent medical help.

Through PocketWorld, we demonstrate that a zero-internet connection is no longer a barrier to safety, navigation, and learning.
