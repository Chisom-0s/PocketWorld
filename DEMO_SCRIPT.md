# Demo Walkthrough Script - PocketWorld

Use this script to record the hackathon demo video or present to the Google Gemma hackathon judges.

---

## 🎬 Act 1: The Problem & Hook (0:00 - 0:30)
- **Visual**: Start on the Home Dashboard page of PocketWorld (slate-950 dark premium theme). Show the floating "Local AI: Offline Mode" badge.
- **Narrator Cues**:
  > "Imagine landing in a foreign country with no internet, no cell data, and no way to read signs, buy transit tickets, or ask for help. This is what we call connection vulnerability, and it happens to thousands of students, travelers, and humanitarian workers daily. Meet PocketWorld: your entire world, offline."

---

## 🗺️ Act 2: Map Caching (0:30 - 1:00)
- **Visual**: Navigate to **Maps**. Pan around Paris, and click "Save Viewport". Show the download progress bar moving, and tile count index increasing.
- **Narrator Cues**:
  > "PocketWorld integrates an interactive Leaflet map that intercepts request tile parameters. If you are online, it caches OSM tiles on-the-fly into IndexedDB. If you are offline, it loads binary graphics directly from local storage. Watch as we download our viewport map and zoom in—completely offline."

---

## 🗣️ Act 3: AI Translation & TTS (1:00 - 1:40)
- **Visual**: Navigate to **Translate**. Type *"Where can I buy a train ticket to downtown?"* and hit Translate. Click the speak (audio) icon to play French audio. Toggle **Conversation Mode** and show the face-to-face split screen textboxes.
- **Narrator Cues**:
  > "Next, communication. Powered by a local Gemma 4 model via llama.cpp, our service translates custom phrases, phonetics, and literal meanings in under a second. Our native Web Speech Synthesis engine plays translated audio, working entirely without internet. For face-to-face dialog, the Conversation Mode flips the top half of the screen so two speakers can talk standing opposite each other."

---

## 🚨 Act 4: Emergency Assistance (1:40 - 2:20)
- **Visual**: Navigate to **Emergency**. Click the red **Hospital** touch key. Show the translation "J'ai besoin d'un médecin", phonetic pronunciation, and critical checklist steps. Show the offline ICE emergency contact notebook.
- **Narrator Cues**:
  > "In a crisis, seconds count. PocketWorld features an Emergency Mode with high-contrast, large touch targets. With one click, it queries pre-loaded offline databases to display translations, phonetic phonetic guides, and safety steps instantly. You can also save Emergency ICE contacts locally."

---

## 🏁 Act 5: Interactive Story Walkthrough & Outro (2:20 - 3:00)
- **Visual**: Navigate to **More**, select **Paris Demo**, and click **Launch Guided Simulation Tour**. Walk through the 4 steps showing the floating tutorial overlay pops up.
- **Narrator Cues**:
  > "To make judging simple, we built a Guided Simulation Tour directly in the app. It steps you through Tobi's story as a Nigerian student surviving in Paris offline. PocketWorld is built on zero-dependency architectures, ready to help anyone, anywhere. PocketWorld: Your entire world, offline. Thank you!"
