/**
 * J.A.R.V.I.S. Voice Engine (v4 - Strict Half-Duplex Alternation)
 * 
 * Rules:
 * 1. Strict alternation: When Jarvis speaks, mic is completely OFF.
 * 2. If Jarvis is speaking and Daniel clicks the mic (or Spacebar), Jarvis stops speaking immediately and mic turns ON.
 * 3. If Daniel has NOT clicked the mic, Jarvis continues speaking to completion.
 * 4. When Jarvis finishes speaking, mic remains OFF (IDLE standby).
 */

class VoiceEngine {
  constructor(options = {}) {
    this.onSpeechResult = options.onSpeechResult || (() => {});
    this.onSpeechInterim = options.onSpeechInterim || (() => {});
    this.onStateChange = options.onStateChange || (() => {});
    this.onSpeakStart = options.onSpeakStart || (() => {});
    this.onSpeakEnd = options.onSpeakEnd || (() => {});
    this.onDiagnostic = options.onDiagnostic || (() => {});

    this.recognition = null;
    this.isListening = false;
    this.continuousMode = false;
    this.isSpeaking = false;
    this.selectedVoice = null;
    this.isUnlocked = false;
    this.audioElement = new Audio();
    this.audioElement.crossOrigin = 'anonymous';

    this.initAudioElement();
    this.initRecognition();
    this.initSynthesis();
  }

  static getTimeGreeting() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return 'Buenos días, Daniel';
    } else if (hour >= 12 && hour < 20) {
      return 'Buenas tardes, Daniel';
    } else {
      return 'Buenas noches, Daniel';
    }
  }

  initAudioElement() {
    this.audioElement.addEventListener('play', () => {
      this.isSpeaking = true;
      // Guarantee mic is completely stopped while Jarvis is speaking
      this.stopListening();
      this.onStateChange('SPEAKING');
      this.onSpeakStart();
    });

    this.audioElement.addEventListener('ended', () => {
      this.isSpeaking = false;
      this.onSpeakEnd();
      // When speech ends, return to IDLE without opening mic
      this.onStateChange('IDLE');
      this.onDiagnostic('Jarvis en espera. Presione el micrófono para hablar.');
    });

    this.audioElement.addEventListener('error', (e) => {
      console.warn('Audio streaming notice:', e);
      this.isSpeaking = false;
      this.onSpeakEnd();
      this.onStateChange('IDLE');
    });
  }

  initRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.onDiagnostic('SpeechRecognition API no soportada en este navegador. Use Chrome o Edge.');
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = true;
    this.recognition.maxAlternatives = 1;

    const browserLang = navigator.language || 'es-ES';
    this.recognition.lang = browserLang.startsWith('es') ? browserLang : 'es-ES';

    this.recognition.onstart = () => {
      this.isListening = true;
      this.onStateChange('LISTENING');
      this.onDiagnostic(`Micrófono abierto [${this.recognition.lang}]. Hable ahora...`);
    };

    this.recognition.onspeechstart = () => {
      this.onDiagnostic('Voz humana detectada...');
    };

    this.recognition.onresult = (event) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i][0];
        if (event.results[i].isFinal) {
          final += item.transcript;
        } else {
          interim += item.transcript;
        }
      }

      if (interim) {
        this.onSpeechInterim(interim);
      }

      if (final && final.trim()) {
        const cleanText = final.trim();
        this.onDiagnostic(`Reconocido: "${cleanText}"`);
        // Immediately close the mic when user finishes sentence
        this.stopListening();
        this.onSpeechResult(cleanText);
      }
    };

    this.recognition.onerror = (event) => {
      if (event.error === 'not-allowed') {
        this.onDiagnostic('ERROR: Permiso de micrófono denegado.');
        this.onStateChange('MIC_BLOCKED');
      } else if (event.error !== 'no-speech') {
        this.onDiagnostic(`Evento STT: ${event.error}`);
      }
    };

    this.recognition.onend = () => {
      this.isListening = false;
      // Strictly do NOT auto-restart unless continuous mode is explicitly toggled by user
      if (this.continuousMode && !this.isSpeaking) {
        setTimeout(() => {
          if (this.continuousMode && !this.isSpeaking && !this.isListening) {
            try { this.recognition.start(); } catch (e) {}
          }
        }, 150);
      } else {
        if (!this.isSpeaking) {
          this.onStateChange('IDLE');
        }
      }
    };
  }

  initSynthesis() {
    if (!('speechSynthesis' in window)) return;

    const selectBestVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return;
      const spanishVoices = voices.filter(v => v.lang.startsWith('es') || v.lang.includes('ES'));
      // Prefer Spanish female voices (Elvira, Mónica, Helena, Laura, Lucía, etc.)
      const preferred = spanishVoices.find(v => 
        v.name.includes('Elvira') || 
        v.name.includes('Mónica') || 
        v.name.includes('Helena') || 
        v.name.includes('Laura') ||
        v.name.includes('Lucia') ||
        v.name.includes('Paulina') ||
        v.name.includes('Google español')
      ) || spanishVoices[0] || voices[0];
      this.selectedVoice = preferred;
    };

    selectBestVoice();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = selectBestVoice;
    }
  }

  unlockAudio() {
    this.isUnlocked = true;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.resume();
    }
  }

  // User explicitly pressed Mic button or Spacebar
  handleMicButtonAction() {
    this.unlockAudio();

    // RULE: If Jarvis is speaking, stop speaking immediately and start listening!
    if (this.isSpeaking) {
      this.stopSpeaking();
      setTimeout(() => {
        this.startListening();
      }, 50);
      return;
    }

    // If Jarvis is NOT speaking: toggle listening
    if (this.isListening) {
      this.stopListening();
    } else {
      this.startListening();
    }
  }

  startListening() {
    this.unlockAudio();
    // Safety check: Never start listening if Jarvis is speaking
    if (this.isSpeaking) {
      this.stopSpeaking();
    }

    if (!this.recognition) return;
    try {
      this.recognition.start();
    } catch (e) {
      try {
        this.recognition.stop();
        setTimeout(() => {
          try { this.recognition.start(); } catch (err) {}
        }, 80);
      } catch (err) {}
    }
  }

  stopListening() {
    if (this.recognition) {
      try {
        this.recognition.abort(); // abort immediately stops capture
      } catch (e) {
        try { this.recognition.stop(); } catch (err) {}
      }
    }
    this.isListening = false;
    if (!this.isSpeaking) {
      this.onStateChange('IDLE');
      this.onDiagnostic('Micrófono cerrado. Presione el reactor para hablar.');
    }
  }

  stopSpeaking() {
    // Halt neural audio stream
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.currentTime = 0;
      this.audioElement.src = '';
    }

    // Halt native speech synthesis
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    this.isSpeaking = false;
    this.onSpeakEnd();
  }

  setContinuous(enabled) {
    this.continuousMode = enabled;
    if (enabled && !this.isSpeaking) {
      this.startListening();
    } else if (!enabled) {
      this.stopListening();
    }
  }

  // Main Speak function: Mic is guaranteed to be OFF while speaking
  async speak(text, options = {}) {
    this.unlockAudio();
    
    // Stop any existing mic listening before speaking
    this.stopListening();
    this.stopSpeaking();

    this.isSpeaking = true;
    this.onStateChange('SPEAKING');
    this.onSpeakStart();

    const cleanText = text
      .replace(/[*#`_~[\]()]/g, '')
      .replace(/https?:\/\/\S+/g, 'enlace')
      .trim();

    // 1. High-Fidelity Edge-TTS Neural Stream
    try {
      const voice = options.voice || 'es-ES-ElviraNeural';
      const url = `/api/tts?voice=${encodeURIComponent(voice)}&text=${encodeURIComponent(cleanText)}`;
      
      this.audioElement.src = url;
      await this.audioElement.play();
      this.onDiagnostic('Voz Neural activa (Micrófono cerrado mientras habla)');
      return;
    } catch (err) {
      console.warn('Neural TTS stream playback failed, using Web Speech fallback:', err);
    }

    // 2. Web Speech Synthesis Fallback
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      if (this.selectedVoice) utterance.voice = this.selectedVoice;
      utterance.pitch = 0.94;
      utterance.rate = 1.04;
      utterance.lang = 'es-ES';

      utterance.onend = () => {
        this.isSpeaking = false;
        this.onSpeakEnd();
        this.onStateChange('IDLE');
        this.onDiagnostic('Jarvis en espera. Presione el micrófono para hablar.');
      };

      utterance.onerror = () => {
        this.isSpeaking = false;
        this.onSpeakEnd();
        this.onStateChange('IDLE');
      };

      window.speechSynthesis.speak(utterance);
    }
  }
}

window.VoiceEngine = VoiceEngine;
