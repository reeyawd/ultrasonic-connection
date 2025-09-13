# Phone App Implementation Guide

> Step-by-step guide for building the phone-side audio decoder and control interface

## 🎯 Component Purpose

The phone app serves as the **detector** and **controller**:
1. Captures microphone audio and detects pairing tokens
2. Decodes FSK signals using real-time frequency detection
3. Connects to WebSocket server after successful pairing
4. Sends control commands to paired computer
5. Provides simple touch interface for demo interactions

## 📁 File Structure

```
/phone-app/
├── index.html              # Main application entry point
├── styles.css              # Mobile-optimized UI styling
├── src/
│   ├── main.js            # Application initialization
│   ├── audio/
│   │   ├── fsk-decoder.js    # Audio signal detection
│   │   ├── goertzel-detector.js # Frequency analysis algorithm
│   │   ├── audio-processor.js   # Real-time audio processing
│   │   └── token-validator.js   # Token format validation
│   ├── websocket/
│   │   ├── client.js         # WebSocket connection handling
│   │   └── command-sender.js # Control command transmission
│   ├── ui/
│   │   ├── detection-ui.js   # Audio detection interface
│   │   ├── control-panel.js  # Demo control buttons
│   │   ├── connection-setup.js # Network configuration UI
│   │   ├── qr-scanner.js     # QR code scanning for auto-connect
│   │   └── status-display.js # Connection status indicators
│   └── utils/
│       ├── logger.js         # Debug logging utility
│       └── config.js         # Shared configuration
```

## 🏗️ Core Implementation Steps

### Step 1: Application Bootstrap (`src/main.js`)

```javascript
// Main application entry point - coordinates phone-side functionality
import { AudioProcessor } from './audio/audio-processor.js';
import { WebSocketClient } from './websocket/client.js';
import { DetectionUI } from './ui/detection-ui.js';
import { ControlPanel } from './ui/control-panel.js';
import { ConnectionSetup } from './ui/connection-setup.js';
import { QRScanner } from './ui/qr-scanner.js';
import { ErrorModal, ERROR_MESSAGES } from './ui/error-modal.js';
import { Logger } from './utils/logger.js';

class PhoneApp {
  constructor() {
    this.logger = new Logger('PhoneApp');
    this.audioProcessor = new AudioProcessor();
    this.wsClient = new WebSocketClient();
    this.detectionUI = new DetectionUI();
    this.controlPanel = new ControlPanel();
    this.connectionSetup = new ConnectionSetup();
    this.qrScanner = new QRScanner();
    this.errorModal = new ErrorModal();
    
    this.isListening = false;
    this.isPaired = false;
    this.pairedComputerId = null;
    this.computerURL = null;
    this.appState = 'setup'; // 'setup', 'connecting', 'listening', 'paired'
  }

  async initialize() {
    this.logger.info('Initializing phone app...');
    
    try {
      // Setup connection setup events
      this.connectionSetup.on('connectionMethod', (method) => this.handleConnectionMethod(method));
      this.connectionSetup.on('manualConnection', (url) => this.connectToComputer(url));
      this.connectionSetup.on('scanQR', () => this.startQRScanning());
      this.connectionSetup.on('autoDiscover', () => this.startAutoDiscovery());
      
      // Setup QR scanner events
      this.qrScanner.on('qrDetected', (data) => this.handleQRConnection(data));
      this.qrScanner.on('scanError', (error) => this.onQRScanError(error));
      
      // Setup audio processor events
      this.audioProcessor.on('tokenDetected', (token) => this.onTokenDetected(token));
      this.audioProcessor.on('detectionError', (error) => this.onDetectionError(error));
      this.audioProcessor.on('noiseLevel', (level) => this.detectionUI.updateNoiseLevel(level));
      
      // Setup WebSocket events
      this.wsClient.on('connected', () => this.onWebSocketConnected());
      this.wsClient.on('pairingSuccess', (computerId) => this.onPairingSuccess(computerId));
      this.wsClient.on('commandSent', (command) => this.onCommandSent(command));
      this.wsClient.on('connectionError', (error) => this.onConnectionError(error));
      
      // Setup control panel events
      this.controlPanel.on('commandTriggered', (command) => this.sendCommand(command));
      this.controlPanel.on('disconnect', () => this.disconnect());
      
      // Request microphone permission early
      await this.requestMicrophonePermission();
      
      // Show connection setup UI
      this.showConnectionSetup();
      
      this.logger.info('Phone app initialized successfully');
      
    } catch (error) {
      this.logger.error('Initialization failed:', error);
      this.errorModal.show(
        ERROR_MESSAGES.INITIALIZATION_FAILED.title,
        ERROR_MESSAGES.INITIALIZATION_FAILED.message,
        'error'
      );
    }
  }

  showConnectionSetup() {
    this.appState = 'setup';
    this.connectionSetup.show();
    this.detectionUI.hide();
    this.controlPanel.hide();
  }

  async handleConnectionMethod(method) {
    this.logger.info('Connection method selected:', method);
    
    switch (method) {
      case 'qr':
        await this.startQRScanning();
        break;
      case 'manual':
        this.connectionSetup.showManualEntry();
        break;
      case 'auto':
        await this.startAutoDiscovery();
        break;
    }
  }

  async startQRScanning() {
    try {
      this.connectionSetup.hide();
      await this.qrScanner.start();
    } catch (error) {
      this.logger.error('QR scanning failed:', error);
      this.errorModal.show(
        ERROR_MESSAGES.QR_SCAN_FAILED.title,
        ERROR_MESSAGES.QR_SCAN_FAILED.message,
        'error'
      );
      this.showConnectionSetup();
    }
  }

  handleQRConnection(qrData) {
    try {
      const connectionInfo = JSON.parse(qrData);
      if (connectionInfo.url) {
        this.qrScanner.stop();
        this.connectToComputer(connectionInfo.url);
      } else {
        throw new Error('Invalid QR code format');
      }
    } catch (error) {
      this.logger.error('QR data parsing failed:', error);
      this.errorModal.show(
        'Invalid QR Code',
        'The scanned QR code is not a valid connection code.',
        'error'
      );
    }
  }

  async startAutoDiscovery() {
    this.logger.info('Starting auto-discovery...');
    // TODO: Implement network discovery (mDNS, broadcast listening)
    // For now, show message that auto-discovery is not implemented
    this.errorModal.show(
      'Auto-Discovery',
      'Auto-discovery is not yet implemented. Please use QR code or manual entry.',
      'info'
    );
    this.showConnectionSetup();
  }

  async connectToComputer(websocketURL) {
    try {
      this.appState = 'connecting';
      this.computerURL = websocketURL;
      this.connectionSetup.hide();
      
      this.logger.info('Connecting to computer:', websocketURL);
      await this.wsClient.connect(websocketURL);
      
    } catch (error) {
      this.logger.error('Connection failed:', error);
      this.errorModal.show(
        ERROR_MESSAGES.CONNECTION_FAILED.title,
        ERROR_MESSAGES.CONNECTION_FAILED.message + ': ' + error.message,
        'error'
      );
      this.showConnectionSetup();
    }
  }

  async requestMicrophonePermission() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 44100,
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
      
      // Stop the stream immediately - we just needed permission
      stream.getTracks().forEach(track => track.stop());
      this.logger.info('Microphone permission granted');
      
    } catch (error) {
      this.logger.error('Microphone permission denied:', error);
      this.errorModal.show(
        ERROR_MESSAGES.MICROPHONE_PERMISSION_DENIED.title,
        ERROR_MESSAGES.MICROPHONE_PERMISSION_DENIED.message,
        'error'
      );
      throw error;
    }
  }

  async startListening() {
    if (this.isListening) return;
    
    try {
      this.logger.info('Starting audio detection...');
      await this.audioProcessor.startListening();
      this.isListening = true;
      this.detectionUI.showListeningState();
      
    } catch (error) {
      this.logger.error('Failed to start listening:', error);
      this.errorModal.show(
        ERROR_MESSAGES.AUDIO_CAPTURE_FAILED.title,
        ERROR_MESSAGES.AUDIO_CAPTURE_FAILED.message,
        'error'
      );
    }
  }

  stopListening() {
    if (!this.isListening) return;
    
    this.audioProcessor.stopListening();
    this.isListening = false;
    this.detectionUI.showIdleState();
    this.logger.info('Stopped audio detection');
  }

  // Implementation continues in next sections...
}

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new PhoneApp();
  app.initialize().catch(console.error);
});
```

### Step 2: Real-time Audio Processing (`src/audio/audio-processor.js`)

```javascript
// Real-time audio capture and FSK signal detection
import { FSKDecoder } from './fsk-decoder.js';
import { CONFIG } from '../utils/config.js';
import { Logger } from '../utils/logger.js';

export class AudioProcessor extends EventTarget {
  constructor() {
    super();
    this.logger = new Logger('AudioProcessor');
    this.audioContext = null;
    this.mediaStream = null;
    this.analyser = null;
    this.processor = null;
    this.fskDecoder = new FSKDecoder();
    
    this.isProcessing = false;
    this.noiseFloor = 0;
    this.bufferSize = CONFIG.AUDIO.BUFFER_SIZE;
  }

  async startListening() {
    try {
      // Initialize Web Audio API with low-latency settings
      const audioContextOptions = {
        latencyHint: 'interactive',
        sampleRate: CONFIG.AUDIO.SAMPLE_RATE
      };
      
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)(audioContextOptions);
      
      // Get microphone stream with optimal settings
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: CONFIG.AUDIO.SAMPLE_RATE,
          channelCount: 1,
          echoCancellation: false,  // Critical for frequency detection
          noiseSuppression: false,  // Don't filter our target frequencies
          autoGainControl: false    // Maintain consistent signal levels
        }
      });
      
      // Create audio processing pipeline
      const source = this.audioContext.createMediaStreamSource(this.mediaStream);
      
      // Create analyser for frequency analysis
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 4096;  // High resolution for precise frequency detection
      this.analyser.smoothingTimeConstant = 0;  // No smoothing for real-time response
      
      // Create script processor for real-time analysis
      this.processor = this.audioContext.createScriptProcessor(this.bufferSize, 1, 1);
      this.processor.onaudioprocess = (event) => this.processAudioBuffer(event);
      
      // Connect audio pipeline
      source.connect(this.analyser);
      this.analyser.connect(this.processor);
      this.processor.connect(this.audioContext.destination);
      
      this.isProcessing = true;
      this.logger.info(`Audio processing started: ${this.audioContext.sampleRate}Hz, ` +
                      `buffer: ${this.bufferSize}, latency: ${this.audioContext.baseLatency * 1000}ms`);
      
      // Start noise floor calibration
      this.calibrateNoiseFloor();
      
    } catch (error) {
      this.logger.error('Audio processing startup failed:', error);
      this.dispatchEvent(new CustomEvent('detectionError', { detail: error }));
      throw error;
    }
  }

  processAudioBuffer(event) {
    if (!this.isProcessing) return;
    
    const inputBuffer = event.inputBuffer;
    const inputData = inputBuffer.getChannelData(0);
    
    // Calculate current noise level for adaptive thresholding
    const currentLevel = this.calculateRMSLevel(inputData);
    this.dispatchEvent(new CustomEvent('noiseLevel', { detail: currentLevel }));
    
    // Process audio through FSK decoder
    const detectionResult = this.fskDecoder.processAudioBlock(inputData, this.audioContext.sampleRate);
    
    if (detectionResult.tokenDetected) {
      this.logger.info('Token detected:', detectionResult.token);
      this.dispatchEvent(new CustomEvent('tokenDetected', { detail: detectionResult.token }));
      this.stopListening(); // Stop after successful detection
    }
  }

  calculateRMSLevel(samples) {
    let sum = 0;
    for (let i = 0; i < samples.length; i++) {
      sum += samples[i] * samples[i];
    }
    return Math.sqrt(sum / samples.length);
  }

  calibrateNoiseFloor() {
    // Collect noise samples for first few seconds to establish baseline
    let sampleCount = 0;
    let noiseSum = 0;
    const targetSamples = CONFIG.AUDIO.NOISE_FLOOR_SAMPLES;
    
    const calibrationInterval = setInterval(() => {
      if (sampleCount >= targetSamples || !this.isProcessing) {
        this.noiseFloor = noiseSum / sampleCount;
        this.fskDecoder.setNoiseFloor(this.noiseFloor);
        this.logger.info(`Noise floor calibrated: ${this.noiseFloor.toFixed(4)}`);
        clearInterval(calibrationInterval);
        return;
      }
      
      // Get current frequency data for noise estimation
      const frequencyData = new Float32Array(this.analyser.frequencyBinCount);
      this.analyser.getFloatFrequencyData(frequencyData);
      
      // Calculate average magnitude in our target frequency range
      const startBin = this.frequencyToBin(CONFIG.AUDIO.FREQ_0 - 500);
      const endBin = this.frequencyToBin(CONFIG.AUDIO.FREQ_1 + 500);
      
      let bandSum = 0;
      let bandCount = 0;
      for (let i = startBin; i <= endBin; i++) {
        bandSum += Math.pow(10, frequencyData[i] / 20); // Convert dB to linear
        bandCount++;
      }
      
      noiseSum += bandSum / bandCount;
      sampleCount++;
    }, 50); // Sample every 50ms
  }

  frequencyToBin(frequency) {
    return Math.round(frequency * this.analyser.fftSize / this.audioContext.sampleRate);
  }

  stopListening() {
    this.isProcessing = false;
    
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    
    if (this.analyser) {
      this.analyser.disconnect();
      this.analyser = null;
    }
    
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    
    this.logger.info('Audio processing stopped');
  }

  getProcessingStats() {
    if (!this.audioContext) return null;
    
    return {
      sampleRate: this.audioContext.sampleRate,
      bufferSize: this.bufferSize,
      baseLatency: this.audioContext.baseLatency * 1000,
      noiseFloor: this.noiseFloor,
      isProcessing: this.isProcessing
    };
  }
}
```

### Step 3: Goertzel Frequency Detection (`src/audio/goertzel-detector.js`)

```javascript
// Optimized Goertzel algorithm for real-time single-frequency detection
import { CONFIG } from '../utils/config.js';
import { Logger } from '../utils/logger.js';

export class GoertzelDetector {
  constructor(targetFrequency, sampleRate, blockSize) {
    this.targetFreq = targetFrequency;
    this.sampleRate = sampleRate;
    this.blockSize = blockSize;
    this.logger = new Logger(`Goertzel-${targetFrequency}Hz`);
    
    // Pre-calculate coefficients for efficiency
    this.omega = (2 * Math.PI * targetFrequency) / sampleRate;
    this.cosine = Math.cos(this.omega);
    this.sine = Math.sin(this.omega);
    this.coefficient = 2 * this.cosine;
    
    // Adaptive threshold variables
    this.noiseFloor = 0;
    this.adaptiveThreshold = CONFIG.AUDIO.DETECTION_THRESHOLD;
    this.magnitudeHistory = [];
    this.historyLength = 10;
    
    this.logger.debug(`Initialized for ${targetFrequency}Hz, ω=${this.omega.toFixed(4)}, coeff=${this.coefficient.toFixed(4)}`);
  }

  // Process audio block and return magnitude
  processSamples(samples) {
    let q0 = 0, q1 = 0, q2 = 0;
    
    // Core Goertzel algorithm - optimized for performance
    for (let i = 0; i < samples.length; i++) {
      q0 = this.coefficient * q1 - q2 + samples[i];
      q2 = q1;
      q1 = q0;
    }
    
    // Calculate magnitude using final values
    const real = (q1 - q2 * this.cosine);
    const imag = (q2 * this.sine);
    const magnitude = Math.sqrt(real * real + imag * imag);
    
    // Normalize by block size for consistent readings
    const normalizedMagnitude = magnitude / samples.length;
    
    // Update magnitude history for adaptive thresholding
    this.magnitudeHistory.push(normalizedMagnitude);
    if (this.magnitudeHistory.length > this.historyLength) {
      this.magnitudeHistory.shift();
    }
    
    return normalizedMagnitude;
  }

  // Check if magnitude indicates presence of target frequency
  isFrequencyPresent(magnitude) {
    // Use adaptive threshold if available
    const threshold = this.getAdaptiveThreshold();
    const isPresent = magnitude > threshold;
    
    if (isPresent) {
      this.logger.debug(`Frequency detected: mag=${magnitude.toFixed(4)}, threshold=${threshold.toFixed(4)}`);
    }
    
    return isPresent;
  }

  getAdaptiveThreshold() {
    if (this.magnitudeHistory.length < 3) {
      return this.adaptiveThreshold;
    }
    
    // Calculate baseline from recent history (excluding current peak)
    const sortedHistory = [...this.magnitudeHistory].sort((a, b) => a - b);
    const baseline = sortedHistory[Math.floor(sortedHistory.length * 0.3)]; // 30th percentile
    
    // Adaptive threshold is baseline + noise floor + safety margin
    const adaptiveThreshold = Math.max(
      baseline + this.noiseFloor * 2,
      this.adaptiveThreshold,
      0.001 // Minimum threshold
    );
    
    return adaptiveThreshold;
  }

  setNoiseFloor(noiseFloor) {
    this.noiseFloor = noiseFloor;
    this.logger.debug(`Noise floor updated: ${noiseFloor.toFixed(4)}`);
  }

  // Reset detector state (useful between detection attempts)
  reset() {
    this.magnitudeHistory = [];
    this.logger.debug('Detector state reset');
  }

  // Get detector performance statistics
  getStats() {
    const recentMagnitudes = this.magnitudeHistory.slice(-5);
    const avgMagnitude = recentMagnitudes.reduce((a, b) => a + b, 0) / recentMagnitudes.length;
    
    return {
      targetFrequency: this.targetFreq,
      currentThreshold: this.getAdaptiveThreshold(),
      averageMagnitude: avgMagnitude || 0,
      noiseFloor: this.noiseFloor,
      historyLength: this.magnitudeHistory.length
    };
  }
}
```

### Step 4: FSK Decoder Implementation (`src/audio/fsk-decoder.js`)

```javascript
// FSK signal decoder with bit stream reconstruction and token validation
import { GoertzelDetector } from './goertzel-detector.js';
import { TokenValidator } from './token-validator.js';
import { CONFIG } from '../utils/config.js';
import { Logger } from '../utils/logger.js';

export class FSKDecoder {
  constructor() {
    this.logger = new Logger('FSKDecoder');
    this.freq0Detector = null;
    this.freq1Detector = null;
    this.tokenValidator = new TokenValidator();
    
    // Bit detection state
    this.bitBuffer = [];
    this.currentBitDuration = 0;
    this.samplesPerBit = 0;
    this.bitSampleCounter = 0;
    this.detectionStartTime = null;
    
    // Token reconstruction state
    this.bitStream = [];
    this.syncFound = false;
    this.tokenInProgress = false;
    
    this.logger.info('FSK Decoder initialized');
  }

  // Initialize detectors with current audio context parameters
  initialize(sampleRate) {
    const bitDurationMs = CONFIG.AUDIO.BIT_DURATION;
    this.samplesPerBit = Math.floor((bitDurationMs / 1000) * sampleRate);
    
    // Create Goertzel detectors for both frequencies
    this.freq0Detector = new GoertzelDetector(CONFIG.AUDIO.FREQ_0, sampleRate, this.samplesPerBit);
    this.freq1Detector = new GoertzelDetector(CONFIG.AUDIO.FREQ_1, sampleRate, this.samplesPerBit);
    
    this.logger.info(`Detectors initialized: ${this.samplesPerBit} samples per bit (${bitDurationMs}ms)`);
  }

  processAudioBlock(audioSamples, sampleRate) {
    // Initialize detectors if not done yet
    if (!this.freq0Detector) {
      this.initialize(sampleRate);
    }
    
    // Process samples for frequency detection
    const freq0Magnitude = this.freq0Detector.processSamples(audioSamples);
    const freq1Magnitude = this.freq1Detector.processSamples(audioSamples);
    
    // Detect bit based on frequency magnitudes
    const detectedBit = this.detectBit(freq0Magnitude, freq1Magnitude);
    
    if (detectedBit !== null) {
      const result = this.processBit(detectedBit);
      
      if (result.tokenDetected) {
        return {
          tokenDetected: true,
          token: result.token,
          detectionTime: Date.now() - this.detectionStartTime
        };
      }
    }
    
    return { tokenDetected: false };
  }

  detectBit(freq0Magnitude, freq1Magnitude) {
    const freq0Present = this.freq0Detector.isFrequencyPresent(freq0Magnitude);
    const freq1Present = this.freq1Detector.isFrequencyPresent(freq1Magnitude);
    
    // Simple decision logic with confidence scoring
    if (freq0Present && !freq1Present) {
      this.logger.debug(`Bit 0 detected: f0=${freq0Magnitude.toFixed(4)}, f1=${freq1Magnitude.toFixed(4)}`);
      return 0;
    } else if (freq1Present && !freq0Present) {
      this.logger.debug(`Bit 1 detected: f0=${freq0Magnitude.toFixed(4)}, f1=${freq1Magnitude.toFixed(4)}`);
      return 1;
    } else if (freq0Present && freq1Present) {
      // Both frequencies present - choose stronger one
      const bit = freq1Magnitude > freq0Magnitude ? 1 : 0;
      this.logger.debug(`Ambiguous signal, choosing bit ${bit}`);
      return bit;
    }
    
    // No clear signal detected
    return null;
  }

  processBit(bit) {
    if (!this.detectionStartTime) {
      this.detectionStartTime = Date.now();
    }
    
    this.bitStream.push(bit);
    
    // Look for start marker (1010) to begin token reconstruction
    if (!this.syncFound) {
      if (this.findSyncMarker()) {
        this.syncFound = true;
        this.tokenInProgress = true;
        this.logger.info('Sync marker found, starting token reconstruction');
      }
      
      // Limit bit stream size to prevent memory issues
      if (this.bitStream.length > 100) {
        this.bitStream = this.bitStream.slice(-50);
      }
    }
    
    // If we're in token reconstruction mode, check for complete token
    if (this.tokenInProgress) {
      const tokenResult = this.checkForCompleteToken();
      if (tokenResult.complete) {
        this.reset();
        return {
          tokenDetected: true,
          token: tokenResult.token
        };
      }
    }
    
    return { tokenDetected: false };
  }

  findSyncMarker() {
    const syncPattern = [1, 0, 1, 0]; // Start marker
    const streamLength = this.bitStream.length;
    
    if (streamLength < syncPattern.length) return false;
    
    // Check for sync pattern at the end of bit stream
    for (let i = 0; i < syncPattern.length; i++) {
      if (this.bitStream[streamLength - syncPattern.length + i] !== syncPattern[i]) {
        return false;
      }
    }
    
    return true;
  }

  checkForCompleteToken() {
    const tokenLength = 36; // Total token length in bits
    const syncMarkerLength = 4;
    
    // Find sync marker position in bit stream
    const syncPos = this.findSyncMarkerPosition();
    if (syncPos === -1) return { complete: false };
    
    // Check if we have enough bits for complete token
    const availableBits = this.bitStream.length - syncPos;
    if (availableBits < tokenLength) {
      // Check for timeout
      const elapsed = Date.now() - this.detectionStartTime;
      if (elapsed > CONFIG.PAIRING.TIMEOUT) {
        this.logger.warn('Token reconstruction timeout');
        this.reset();
      }
      return { complete: false };
    }
    
    // Extract complete token
    const tokenBits = this.bitStream.slice(syncPos, syncPos + tokenLength);
    const token = this.bitsToInteger(tokenBits);
    
    // Validate token format
    const validation = this.tokenValidator.validate(token);
    if (validation.valid) {
      this.logger.info(`Valid token reconstructed: ${token.toString(16)}`);
      return {
        complete: true,
        token: validation.sessionId
      };
    } else {
      this.logger.warn('Invalid token format:', validation.error);
      // Continue looking for next potential token
      this.syncFound = false;
      this.tokenInProgress = false;
      return { complete: false };
    }
  }

  findSyncMarkerPosition() {
    const syncPattern = [1, 0, 1, 0];
    
    for (let i = 0; i <= this.bitStream.length - syncPattern.length; i++) {
      let match = true;
      for (let j = 0; j < syncPattern.length; j++) {
        if (this.bitStream[i + j] !== syncPattern[j]) {
          match = false;
          break;
        }
      }
      if (match) return i;
    }
    
    return -1;
  }

  bitsToInteger(bits) {
    let result = 0;
    for (let i = 0; i < bits.length; i++) {
      result = (result << 1) | bits[i];
    }
    return result;
  }

  setNoiseFloor(noiseFloor) {
    if (this.freq0Detector) this.freq0Detector.setNoiseFloor(noiseFloor);
    if (this.freq1Detector) this.freq1Detector.setNoiseFloor(noiseFloor);
  }

  reset() {
    this.bitStream = [];
    this.syncFound = false;
    this.tokenInProgress = false;
    this.detectionStartTime = null;
    
    if (this.freq0Detector) this.freq0Detector.reset();
    if (this.freq1Detector) this.freq1Detector.reset();
    
    this.logger.debug('Decoder state reset');
  }

  getStats() {
    return {
      bitStreamLength: this.bitStream.length,
      syncFound: this.syncFound,
      tokenInProgress: this.tokenInProgress,
      detectionTime: this.detectionStartTime ? Date.now() - this.detectionStartTime : 0,
      freq0Stats: this.freq0Detector ? this.freq0Detector.getStats() : null,
      freq1Stats: this.freq1Detector ? this.freq1Detector.getStats() : null
    };
  }
}
```

### Step 5: Token Validation (`src/audio/token-validator.js`)

```javascript
// Token format validation and CRC verification
import { calculateCRC8 } from '../../shared/crc8.js';
import { Logger } from '../utils/logger.js';

export class TokenValidator {
  constructor() {
    this.logger = new Logger('TokenValidator');
  }

  // Validate 36-bit token format: [START:4][SESSION_ID:20][CRC:8][END:4]
  validate(token) {
    try {
      // Extract bit fields
      const startMarker = (token >> 32) & 0xF;      // Bits 35-32
      const sessionId = (token >> 12) & 0xFFFFF;    // Bits 31-12
      const receivedCRC = (token >> 4) & 0xFF;      // Bits 11-4
      const endMarker = token & 0xF;                // Bits 3-0
      
      this.logger.debug(`Token breakdown: START=${startMarker.toString(2)} ` +
                       `SID=${sessionId.toString(16)} CRC=${receivedCRC.toString(16)} ` +
                       `END=${endMarker.toString(2)}`);
      
      // Validate start marker (1010)
      if (startMarker !== 0b1010) {
        return {
          valid: false,
          error: `Invalid start marker: expected 1010, got ${startMarker.toString(2)}`
        };
      }
      
      // Validate end marker (0101)
      if (endMarker !== 0b0101) {
        return {
          valid: false,
          error: `Invalid end marker: expected 0101, got ${endMarker.toString(2)}`
        };
      }
      
      // Verify CRC-8 checksum
      const calculatedCRC = calculateCRC8(sessionId);
      if (calculatedCRC !== receivedCRC) {
        return {
          valid: false,
          error: `CRC mismatch: expected ${calculatedCRC.toString(16)}, got ${receivedCRC.toString(16)}`
        };
      }
      
      this.logger.info(`Valid token: session ID ${sessionId} (${sessionId.toString(16)})`);
      
      return {
        valid: true,
        sessionId,
        timestamp: Date.now()
      };
      
    } catch (error) {
      this.logger.error('Token validation error:', error);
      return {
        valid: false,
        error: `Validation exception: ${error.message}`
      };
    }
  }

  // Additional validation for session ID format (if needed)
  validateSessionId(sessionId) {
    // Check if session ID is within valid range (20 bits)
    if (sessionId < 0 || sessionId > 0xFFFFF) {
      return {
        valid: false,
        error: `Session ID out of range: ${sessionId}`
      };
    }
    
    // Could add additional checks here (blacklists, format rules, etc.)
    return { valid: true };
  }
}
```

## 📱 Key Phone App Optimizations

### 🎯 **Low-Latency Audio Processing**
- **Interactive latency hint** for minimal audio buffer delay
- **No audio processing effects** (echo cancellation, noise suppression disabled)
- **Optimized Goertzel algorithm** with pre-calculated coefficients
- **Real-time bit detection** without buffering

### 🎚️ **Adaptive Signal Detection**
- **Noise floor calibration** during first few seconds
- **Adaptive thresholding** based on recent signal history
- **Frequency drift tolerance** (±150 Hz)
- **Signal confidence scoring** for ambiguous detections

### 📶 **Robust Token Reconstruction**
- **Sync marker detection** for reliable start point
- **CRC validation** for error detection
- **Timeout handling** to prevent infinite waiting
- **State machine design** for reliable decoding

## 🌐 **Cross-Device Phone Implementation Summary**

The phone implementation now includes comprehensive **cross-device connectivity**:

### 🌐 **Network Configuration**
- **Three connection methods**: QR code (recommended), manual IP entry, auto-discovery
- **QR code scanning** with camera integration for instant setup
- **Manual IP configuration** with simple input interface
- **Network error handling** with clear user feedback

### 📱 **Mobile-Optimized UI**
- **Touch-friendly interface** with large buttons
- **Step-by-step connection flow** guiding users through setup
- **Visual feedback** for connection states and progress
- **Responsive design** that works on all mobile screen sizes

### 🔄 **State Management**
- **App state tracking** (setup → connecting → listening → paired)
- **Automatic reconnection** handling for network drops
- **Error recovery** with option to return to connection setup

The phone implementation focuses on **ease of connection** and **reliable cross-device communication** while maintaining the low-latency audio detection capabilities.

**Additional UI components (ConnectionSetup, QRScanner) will be detailed in separate implementation files as they require camera permissions and QR detection libraries.**
