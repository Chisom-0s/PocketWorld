# Installation & Local Setup - PocketWorld

Follow this step-by-step guide to run the local Gemma server and launch the PocketWorld companion app on your local machine.

---

## 💻 1. Clone & Install Web Client

1. Open your terminal in the workspace root:
   ```bash
   cd c:\Users\dieke\Desktop\PocketWorld
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```

---

## 🧠 2. Setup the Local Gemma Model

PocketWorld uses a local **Gemma 4** GGUF model.

1. Create a `Models` directory (pre-existing in this repo).
2. Download `gemma-4-E2B-it-Q4_K_M.gguf` (approx. 3.4GB) and place it inside the `Models` folder.
3. Start the local server using `llama-server.exe` on port `8080`:
   ```bash
   .\llama-server.exe -m ".\Models\gemma-4-E2B-it-Q4_K_M.gguf" -c 2048 --port 8080 --host 127.0.0.1
   ```
   *Note: If you are running on macOS or Linux, compile/download `llama-server` and run the matching command.*

---

## 🚀 3. Start Development Server

1. Run the local dev server:
   ```bash
   npm run dev
   ```
2. Open your browser and navigate to the address shown (usually `http://localhost:5173`).

---

## 🧪 4. Verify Local Connection

1. On the Home Dashboard, look at the status indicator badge in the top right.
2. If it displays **LOCAL AI (green)**, your client is successfully talking to `llama-server.exe`!
3. If it displays **OFFLINE MODE (yellow)**:
   - Ensure the `llama-server.exe` is running and bound to port `8080`.
   - Go to **More → Settings**, verify the server URL is set to `http://127.0.5.1:8080` (or `http://localhost:8080`), and hit save.
   - Fallbacks will remain active for French/Spanish survival phrasebooks and emergency alerts even when offline.
