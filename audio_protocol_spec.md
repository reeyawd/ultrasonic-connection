# Audio Protocol Specification

> Technical specification for sound-based token transmission using 2-FSK modulation

## 🎵 Protocol Overview

This protocol encodes digital tokens into audio signals using **Frequency Shift Keying (FSK)** with two carrier frequencies. The computer generates these tones, and the phone detects and decodes them.

## 📊 Frequency Specification

### Carrier Frequencies
```javascript
const AUDIO_CONFIG = {
  FREQ_0: 18000,        // 18 kHz for binary '0'
  FREQ_1: 19000,        // 19 kHz for binary '1'  
  BIT_DURATION: 150,    // 150ms per bit
  SAMPLE_RATE: 44100,   // Standard web audio sample rate
  AMPLITUDE: 0.3        // Volume level (0.0 - 1.0)
};
```

### Why These Frequencies?
- **18-19 kHz**: Near-ultrasonic, minimally audible to humans
- **1 kHz separation**: Sufficient for reliable detection
- **Below 20 kHz**: Within Web Audio API reliable range
- **Above 16 kHz**: Avoids most environmental noise

## 📦 Token Format

### Bit Layout (36 bits total)
```
[START:4][SESSION_ID:20][CRC:8][END:4]
```

### Field Definitions
```typescript
interface AudioToken {
  startMarker: 4,     // Always '1010' (sync pattern)
  sessionId: 20,      // Unique pairing identifier  
  crc8: 8,           // Error detection checksum
  endMarker: 4       // Always '0101' (end pattern)
}
```

### Example Token
```javascript
// Session ID: 123456 (20 bits)
// Binary: 1010|00011110001001000000|10110101|0101
// Total transmission time: 36 bits × 150ms = 5.4 seconds
```

## 🎛️ Encoding Process (Computer Side)

### 1. Token Generation
```javascript
// Generate 20-bit session ID
function generateSessionId() {
  return Math.floor(Math.random() * (2**20));
}

// Calculate CRC-8 checksum
function calculateCRC8(data) {
  // Implementation in /src/crypto/crc8.js
  return crc8(data);
}

// Format complete token
function formatToken(sessionId) {
  const startMarker = 0b1010;      // 4 bits
  const endMarker = 0b0101;        // 4 bits
  const crc = calculateCRC8(sessionId); // 8 bits
  
  return (startMarker << 28) | 
         (sessionId << 8) | 
         (crc << 4) | 
         endMarker;
}
```

### 2. FSK Modulation
```javascript
// Convert bit to frequency
function bitToFrequency(bit) {
  return bit === 1 ? AUDIO_CONFIG.FREQ_1 : AUDIO_CONFIG.FREQ_0;
}

// Generate tone for single bit
function generateBitTone(bit, audioContext) {
  const frequency = bitToFrequency(bit);
  const duration = AUDIO_CONFIG.BIT_DURATION / 1000; // Convert to seconds
  
  // Create oscillator for this bit
  const oscillator = audioContext.createOscillator();
  oscillator.frequency.value = frequency;
  oscillator.type = 'sine';
  
  return { oscillator, duration };
}
```

### 3. Audio Buffer Creation
```javascript
// Create complete audio buffer for token
function createTokenBuffer(token, audioContext) {
  const tokenBits = tokenToBitArray(token, 36); // 36-bit array
  const bitDuration = AUDIO_CONFIG.BIT_DURATION / 1000;
  const totalDuration = tokenBits.length * bitDuration;
  
  const buffer = audioContext.createBuffer(
    1, // mono
    totalDuration * AUDIO_CONFIG.SAMPLE_RATE,
    AUDIO_CONFIG.SAMPLE_RATE
  );
  
  // Fill buffer with FSK-modulated signal
  // Implementation in /src/audio/fsk-encoder.js
}
```

## 🎧 Decoding Process (Phone Side)

### 1. Audio Capture Setup
```javascript
// Initialize microphone input
async function setupAudioInput() {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      sampleRate: 44100,
      channelCount: 1,
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false
    }
  });
  
  return stream;
}
```

### 2. Real-time Frequency Detection
```javascript
// Goertzel algorithm for single-frequency detection
class GoertzelDetector {
  constructor(targetFreq, sampleRate, blockSize) {
    this.targetFreq = targetFreq;
    this.sampleRate = sampleRate;
    this.blockSize = blockSize;
    
    // Pre-calculate coefficients
    this.omega = (2 * Math.PI * targetFreq) / sampleRate;
    this.cosine = Math.cos(this.omega);
    this.coefficient = 2 * this.cosine;
  }
  
  // Process audio block and return magnitude
  processSamples(samples) {
    let q0 = 0, q1 = 0, q2 = 0;
    
    for (let i = 0; i < samples.length; i++) {
      q0 = this.coefficient * q1 - q2 + samples[i];
      q2 = q1;
      q1 = q0;
    }
    
    // Calculate magnitude
    const magnitude = Math.sqrt(q1*q1 + q2*q2 - q1*q2*this.coefficient);
    return magnitude;
  }
}
```

### 3. Bit Stream Decoding
```javascript
// Detect bits from frequency magnitudes  
function detectBit(freq0Magnitude, freq1Magnitude, threshold) {
  const ratio = freq1Magnitude / (freq0Magnitude + freq1Magnitude);
  
  if (ratio > 0.6) return 1;      // Strong freq1 signal
  if (ratio < 0.4) return 0;      // Strong freq0 signal  
  return null;                    // Ambiguous signal
}

// Reconstruct token from bit stream
function reconstructToken(bitStream) {
  // Look for start marker (1010)
  const startIndex = findStartMarker(bitStream);
  if (startIndex === -1) return null;
  
  // Extract fields
  const sessionId = extractBits(bitStream, startIndex + 4, 20);
  const receivedCRC = extractBits(bitStream, startIndex + 24, 8);
  const endMarker = extractBits(bitStream, startIndex + 32, 4);
  
  // Validate end marker (0101)
  if (endMarker !== 0b0101) return null;
  
  // Verify CRC
  const calculatedCRC = calculateCRC8(sessionId);
  if (calculatedCRC !== receivedCRC) return null;
  
  return { sessionId, isValid: true };
}
```

## 🔧 Implementation Files

### Computer Side (`/computer-app/src/audio/`)
- `fsk-encoder.js` - Token to audio conversion
- `audio-generator.js` - Web Audio API setup
- `token-formatter.js` - Bit manipulation utilities

### Phone Side (`/phone-app/src/audio/`)  
- `fsk-decoder.js` - Audio to token conversion
- `goertzel-detector.js` - Frequency detection algorithm
- `audio-processor.js` - Real-time audio analysis

### Shared (`/shared/`)
- `crc8.js` - Checksum calculation
- `audio-config.js` - Frequency constants
- `bit-utils.js` - Binary manipulation helpers

## ⚡ Performance Considerations

### Timing Requirements
- **Bit Detection Window**: 150ms ± 20ms tolerance
- **Processing Latency**: <50ms per bit analysis  
- **Total Decode Time**: <6 seconds maximum
- **CPU Usage**: <20% during active decoding

### Frequency Response
- **Speaker Requirements**: Flat response 16-20 kHz
- **Microphone Requirements**: Sensitivity >-40dB at 18-19 kHz
- **Room Acoustics**: Minimal echo/reverb preferred

### Error Rates
- **Target BER**: <1% (bit error rate)
- **False Positive**: <5% invalid token detection
- **Timeout Handling**: 10-second maximum listen time

## 🐛 Common Issues & Solutions

### Weak Signal Detection
```javascript
// Adaptive threshold based on noise floor
function calculateAdaptiveThreshold(backgroundNoise) {
  return Math.max(backgroundNoise * 3, MIN_THRESHOLD);
}
```

### Frequency Drift
```javascript
// Allow ±100 Hz tolerance for frequency detection
const FREQ_TOLERANCE = 100;
function isFrequencyMatch(detected, target) {
  return Math.abs(detected - target) < FREQ_TOLERANCE;
}
```

### Environmental Noise
```javascript
// Band-pass filter to isolate target frequencies
function createBandPassFilter(audioContext, centerFreq, bandwidth) {
  const filter = audioContext.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = centerFreq;
  filter.Q.value = centerFreq / bandwidth;
  return filter;
}
```