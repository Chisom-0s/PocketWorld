# Contributing to PocketWorld

Thank you for choosing to contribute to PocketWorld! Please review the guidelines below.

---

## 🛠️ Code Conventions

- **TypeScript**: Enforce strict typing. Avoid using `any` whenever possible.
- **Tailwind CSS v4**: All styles are declared in HTML/TSX elements. Define custom themes inside `src/index.css` using native CSS variables.
- **Offline-First Principle**: Do not add dependencies that rely on remote SaaS APIs. Every feature must work locally without internet access.

## 🚀 Development Workflow

1. Fork this repository.
2. Initialize a local GGUF model and run the `llama-server.exe`:
   ```bash
   .\llama-server.exe -m ".\Models\gemma-4-E2B-it-Q4_K_M.gguf" -c 2048 --port 8080 --host 127.0.0.1
   ```
3. Install dev packages:
   ```bash
   npm install
   ```
4. Start local Vite watcher:
   ```bash
   npm run dev
   ```
5. Commit clean, descriptive diffs:
   ```bash
   git commit -m "feat: add offline audio phrase pack"
   ```

## 🧪 Verification Checklists

Before opening a pull request, confirm:
- [ ] TypeScript compiles cleanly: `npm run build`
- [ ] All pages render correctly on standard mobile screen resolutions.
- [ ] Offline databases load and fallbacks activate instantly when server is disabled.
