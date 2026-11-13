# ⚡ ELYA AI — Advanced Personal AI Assistant & Intelligent Conversational Platform

**ELYA AI** is a production-grade, privacy-first personal AI ecosystem combining local edge LLM processing with **Ollama**, seamless **Google Gemini Cloud** failover, **Faster-Whisper / pyttsx3** voice interactivity, document semantic intelligence, and cross-platform **Electron** desktop shells for Windows and macOS.

---

## 🌟 Key Features

1. **Local-First & Privacy Preserving**:
   - Direct integration with local **Ollama** runtimes (`http://localhost:11434`).
   - Supports `llama3.1:8b`, `mistral:7b`, `gemma2:9b`, `phi3:mini`, `qwen2.5:7b`, and `deepseek-r1:8b`.
   - 100% offline edge processing with zero telemetry or data leakage.

2. **Automated Cloud Resilience (Hybrid Engine)**:
   - Automated zero-configuration fallback to **Google Gemini 4 Hydrogen** via `@google/genai` when local Ollama daemon is offline or low on VRAM.

3. **J.A.R.V.I.S. Voice Room (ELYA Voice)**:
   - Futuristic cybernetic audio reactive waveform orb pulsing to frequency spectra.
   - Real-time speech-to-text dictation and speech synthesis playback.
   - Configurable wake-word detection for **"Hey Elya"**.
   - Companion Python voice service with **Faster-Whisper** and **pyttsx3**.

4. **Specialized Assistant Intelligence Modes**:
   - 💻 **Coding Assistant**: Production-grade code generation, syntax highlighting, line numbers, one-click copy, and integrated sandbox execution runner.
   - ✍️ **Writing Assistant**: Executive briefs, strategic memos, tone-adaptive editorial assistance.
   - 🎓 **Learning Assistant**: First-principles technical concept breakdowns with interactive explanations.
   - 📄 **Document Intelligence**: Upload PDF, TXT, Markdown, and code files for grounded Q&A with semantic citations.
   - 🎨 **Creative Engine**: Speculative architecture, narratives, and ideation.

5. **AI Memory & Long-Term Context**:
   - Persistent memory bank remembering user preferences, coding standards, and project constraints.
   - Full privacy controls: view, add, or delete any memory item at will.
   - Custom system behavioral instructions.

6. **Desktop PC Application (Windows & macOS)**:
   - Native Electron shell with acrylic/vibrancy window styling.
   - System tray quick access and global summon shortcut: `Cmd/Ctrl + Shift + E`.
   - Keyboard navigation (`Cmd/Ctrl + K` for new chat).

---

## 🛠️ Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS, Lucide Icons, Web Speech API, HTML5 Canvas.
- **Backend**: Node.js & Express, REST API, Server-Sent Events (SSE) token streaming.
- **AI Integrations**:
  - Local: Ollama REST API (`/api/chat`, `/api/tags`).
  - Cloud: Google Gen AI SDK (`@google/genai` with `gemini-4-hydrogen`).
- **Security & Data**: JWT token authentication, bcrypt password hashing, persistent isolated workspaces.
- **Voice Service**: Python 3.10+, Faster-Whisper, OpenWakeWord, pyttsx3, SoundDevice.
- **Desktop**: Electron, Electron-Builder (Windows NSIS & macOS DMG/Zip).

---

## 🚀 Quick Start Guide

### 1. Launch Web & Server Platform
```bash
npm run dev
```
The server will be live at `http://localhost:3000`.

### 2. Connect Local Ollama (Optional for Local GPU Execution)
1. Install Ollama from [ollama.com](https://ollama.com).
2. Download and run Meta Llama 3.1:
   ```bash
   ollama run llama3.1:8b
   ```
3. ELYA AI automatically detects Ollama running on `http://127.0.0.1:11434`.

### 3. Launch Python Voice Service (Optional for Background Wake-Word)
```bash
cd voice_service
pip install -r requirements.txt
python elya_voice.py --server http://localhost:3000
```

### 4. Build Desktop PC App (Windows & macOS)
```bash
# Test Electron desktop window in dev
npm run electron

# Build standalone distribution installer (.exe / .dmg)
npm run build && npx electron-builder
```

---

## 🔒 Security Architecture
- Password hashes use salt rounds via `bcryptjs`.
- Session tokens are signed via cryptographic JWT.
- Local conversation data stays on your device in `./data/elya_db.json`.
