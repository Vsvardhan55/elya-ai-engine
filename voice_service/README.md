# 🎙️ ELYA AI Voice Engine (Python Service)

The **ELYA Voice Service** provides low-latency local voice integration inspired by J.A.R.V.I.S. architecture:
- **Speech Recognition**: Powered by `faster-whisper` (CTranslate2 optimized OpenAI Whisper).
- **Wake-Word Engine**: Instant detection for "Hey Elya" via `openwakeword`.
- **Text-to-Speech**: Offline low-latency voice synthesis via `pyttsx3`.
- **Audio Capture**: Real-time microphone buffer processing via `sounddevice` and `numpy`.

---

## 🚀 Quick Setup

### 1. Install System Audio Drivers (if required)
- **Linux (Ubuntu/Debian)**: `sudo apt-get install portaudio19-dev python3-pyaudio espeak libespeak1`
- **macOS**: `brew install portaudio`
- **Windows**: Built-in audio drivers work out of the box.

### 2. Install Python Dependencies
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r voice_service/requirements.txt
```

### 3. Launch Voice Service
```bash
python voice_service/elya_voice.py --server http://localhost:3000
```

Say **"Hey Elya"** to activate voice conversation!
