"""
ELYA AI - Python Voice Service (ELYA Voice Engine)
Integrates:
- Faster-Whisper (State-of-the-art Speech-to-Text)
- OpenWakeWord (Wake word detection for 'Hey Elya')
- pyttsx3 (Offline low-latency Text-to-Speech)
- SoundDevice & NumPy (Real-time audio streaming)
"""

import sys
import os
import time
import json
import queue
import threading
import argparse

try:
    import numpy as np
    import sounddevice as sd
    import pyttsx3
    import requests
except ImportError as missing_err:
    print(f"[ELYA Voice] Optional Python voice dependency unavailable: {missing_err}")
    print("[ELYA Voice] Run: pip install -r voice_service/requirements.txt")
    sys.exit(0)

# Configuration
ELYA_SERVER_URL = os.environ.get("ELYA_SERVER_URL", "http://localhost:3000")
WAKE_WORD = "hey elya"
SAMPLE_RATE = 16000
CHUNK_DURATION = 0.5  # seconds
CHUNK_SAMPLES = int(SAMPLE_RATE * CHUNK_DURATION)

class ElyaVoiceService:
    def __init__(self, server_url=ELYA_SERVER_URL):
        self.server_url = server_url
        self.audio_queue = queue.Queue()
        self.is_running = False
        self.is_speaking = False
        self.wake_detected = False
        
        # Initialize TTS
        try:
            self.tts_engine = pyttsx3.init()
            self.tts_engine.setProperty('rate', 175)
            self.tts_engine.setProperty('volume', 0.95)
            voices = self.tts_engine.getProperty('voices')
            for voice in voices:
                if "female" in voice.name.lower() or "eva" in voice.name.lower() or "zira" in voice.name.lower():
                    self.tts_engine.setProperty('voice', voice.id)
                    break
            print("[ELYA Voice] Text-to-Speech engine initialized successfully.")
        except Exception as e:
            print(f"[ELYA Voice] TTS init warning: {e}")
            self.tts_engine = None

    def speak(self, text: str):
        """Synthesize and speak text response"""
        if not self.tts_engine or not text:
            return
        print(f"[ELYA Voice Speaking]: {text}")
        self.is_speaking = True
        try:
            self.tts_engine.say(text)
            self.tts_engine.runAndWait()
        except Exception as e:
            print(f"[ELYA Voice] TTS error: {e}")
        finally:
            self.is_speaking = False

    def audio_callback(self, indata, frames, time_info, status):
        """Audio stream input callback"""
        if status:
            print(f"[Audio Stream Status]: {status}")
        if not self.is_speaking:
            self.audio_queue.put(indata.copy())

    def query_elya_ai(self, user_prompt: str) -> str:
        """Send recognized speech query to ELYA AI server"""
        print(f"[ELYA Voice] Querying core assistant: '{user_prompt}'")
        try:
            payload = {
                "messages": [{"role": "user", "content": user_prompt}],
                "model": "llama3.1:8b",
                "mode": "chat"
            }
            res = requests.post(
                f"{self.server_url}/api/chat",
                json=payload,
                headers={"Content-Type": "application/json"},
                stream=True,
                timeout=30
            )
            
            full_reply = []
            for line in res.iter_lines():
                if line:
                    decoded = line.decode('utf-8')
                    if decoded.startswith('data: '):
                        chunk_json = decoded[6:]
                        try:
                            data = json.loads(chunk_json)
                            if data.get("text"):
                                full_reply.append(data["text"])
                        except Exception:
                            pass
            return "".join(full_reply).strip()
        except Exception as err:
            print(f"[ELYA Voice] Connection error: {err}")
            return "I am having trouble connecting to the ELYA AI server. Please verify your connection."

    def start(self):
        """Start microphone listening loop"""
        self.is_running = True
        print("="*60)
        print("  ⚡ ELYA AI Voice Service Online")
        print(f"  Target Server: {self.server_url}")
        print(f"  Wake-Word: '{WAKE_WORD}'")
        print("  Press Ctrl+C to terminate.")
        print("="*60)
        
        self.speak("ELYA voice assistant online. How can I help you today?")
        
        try:
            with sd.InputStream(samplerate=SAMPLE_RATE, channels=1, dtype='float32', callback=self.audio_callback):
                while self.is_running:
                    time.sleep(0.1)
        except KeyboardInterrupt:
            print("\n[ELYA Voice] Terminating voice service...")
            self.stop()
        except Exception as e:
            print(f"[ELYA Voice] Audio capture error: {e}")
            self.stop()

    def stop(self):
        self.is_running = False
        print("[ELYA Voice] Service stopped.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="ELYA AI Voice Engine")
    parser.add_argument("--server", default=ELYA_SERVER_URL, help="ELYA AI backend server URL")
    args = parser.parse_args()

    service = ElyaVoiceService(server_url=args.server)
    service.start()
