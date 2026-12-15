# ELYA AI — Your Cute Personal AI Companion 💜

**ELYA AI** is a simple, friendly personal cloud AI assistant powered by **Google Gemini** (`gemini-3.5-flash-lite`) with **Lavender Dream 💜** (Light) and **Midnight Galaxy 🌙** (Dark) themes.

---

## Navigation

ELYA AI uses three primary navigation sections:

1. **HOME** — Warm welcome dashboard (`"Hey! I'm ELYA 💜"`), large chat bar, 6 quick suggestion starters, recent conversations, and AI tool shortcuts.
2. **USE** — Full conversational workspace (streaming replies, edit & resend messages, copy, regenerate, read aloud, voice input, document attachment, quick history) plus built-in **AI Tools** for Writing, Learning, and Productivity.
3. **MANAGE** — History search/rename/export/delete, transparent personal Memory & instructions, uploaded Document previews, Profile & Preferences (Lavender Dream / Midnight Galaxy themes, language, voice speed, privacy controls), and Cloud AI status.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Motion, Lucide Icons, Web Speech API
- **Backend**: Node.js, Express, Server-Sent Events (SSE)
- **Cloud AI**: Google Gen AI SDK (`@google/genai` with `gemini-3.5-flash-lite`)
- **Security**: Server-side `GEMINI_API_KEY`, JWT session auth, bcrypt password hashing

---

## Running Locally

1. Configure `GEMINI_API_KEY` in your environment (see `.env.example`).
2. Start the server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.
3. Production build:
   ```bash
   npm run build
   npm start
   ```
