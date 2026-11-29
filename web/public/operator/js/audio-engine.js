/**
 * J.A.R.V.I.S. Audio Engine
 * Provides Web Audio procedural sci-fi UI chimes and real-time microphone frequency analysis.
 */

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.soundEnabled = false; // Muted: no procedural beeps/chimes, clean voice-only experience
    this.micStream = null;
    this.micAnalyser = null;
    this.micDataArray = null;
    this.isListeningMic = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    return this.soundEnabled;
  }

  // Sound effects completely disabled per preference (clean voice-only mode)
  playWakeChime() {}
  playAcknowledge() {}
  playAlert() {}
  playBlip() {}

  // Connect microphone for real-time waveform analysis
  async setupMicStream(onAudioLevelCallback) {
    this.ensureContext();
    if (this.micStream) return true; // Already connected

    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }, 
        video: false 
      });

      const source = this.ctx.createMediaStreamSource(this.micStream);
      this.micAnalyser = this.ctx.createAnalyser();
      this.micAnalyser.fftSize = 128;
      this.micAnalyser.smoothingTimeConstant = 0.4;
      source.connect(this.micAnalyser);

      const bufferLength = this.micAnalyser.frequencyBinCount;
      this.micDataArray = new Uint8Array(bufferLength);
      this.isListeningMic = true;

      const checkLevel = () => {
        if (!this.isListeningMic) return;
        this.micAnalyser.getByteFrequencyData(this.micDataArray);
        
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += this.micDataArray[i];
        }
        const avg = sum / bufferLength;
        const normalized = Math.min(1, avg / 70); // Normalization factor
        
        if (onAudioLevelCallback) {
          onAudioLevelCallback(normalized, avg);
        }
        requestAnimationFrame(checkLevel);
      };

      checkLevel();
      return true;
    } catch (err) {
      console.warn('Microphone stream access notice:', err);
      return false;
    }
  }

  stopMicStream() {
    this.isListeningMic = false;
    if (this.micStream) {
      this.micStream.getTracks().forEach(track => track.stop());
      this.micStream = null;
    }
  }
}

window.AudioEngine = AudioEngine;
