# ELYA AI — Personal Cloud AI Companion

**ELYA AI** is a lightweight, friendly personal AI assistant powered by **Google Gemini** (`gemini-3.5-flash-lite`) with a **Lavender Dream** interface in both Light and Dark modes.

---

## Navigation

ELYA AI is organized into three simple sections:

1. **USE** — Simple Home Screen (`"Hey! I'm ELYA 💜"`) + main conversational AI chat with streaming replies, copy, regenerate, clear conversation, document attachments, and browser voice input.
2. **ACTIONS** — Quick one-click AI actions:
   - Summarize text
   - Explain anything
   - Translate text
   - Write content
   - Improve grammar
   - Generate ideas
   - Analyze uploaded documents
3. **MANAGE** — Search & manage chat history, saved conversations, AI memory, uploaded documents, user profile, Light/Dark theme, and Cloud AI connection status.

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
