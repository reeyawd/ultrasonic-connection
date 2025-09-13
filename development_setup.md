# Development Setup Guide

> Complete development workflow for two-device ultrasonic pairing testing

## 🛠️ Development Environment Setup

### Prerequisites
- **Node.js** (v16+ recommended) for WebSocket server
- **Chrome** on both PC and mobile device
- **Same WiFi network** for both devices
- **Code editor** (VS Code, Cursor, etc.)

### Project Structure for Development
```
/ultrasonic-connection/
├── README.md
├── package.json                 # WebSocket server dependencies
├── server/                      # WebSocket server
│   ├── index.js                # Server entry point
│   ├── package.json            # Server-specific dependencies
│   └── src/
│       ├── session-manager.js  # Device pairing logic
│       └── message-router.js   # Message routing
├── computer-app/               # PC web application
│   ├── index.html             # Main HTML file
│   ├── styles.css             # Styling
│   └── src/                   # JavaScript modules
├── phone-app/                 # Mobile web application
│   ├── index.html             # Main HTML file
│   ├── styles.css             # Mobile-optimized styles
│   └── src/                   # JavaScript modules
├── shared/                    # Shared utilities
│   ├── crc8.js               # CRC calculation
│   ├── audio-config.js       # Audio constants
│   └── bit-utils.js          # Binary helpers
└── docs/                     # Documentation
    ├── api/
    └── implementation/
```

## 🚀 Quick Start Workflow

### Step 1: Clone and Setup
```bash
# Clone or create project
git clone <repository> ultrasonic-connection
cd ultrasonic-connection

# Install server dependencies
npm install
```

### Step 2: Start WebSocket Server
```bash
# Start the server (runs on port 8080 by default)
npm start

# Or run directly
node server/index.js

# Expected output:
# WebSocket server listening on 0.0.0.0:8080
# Local IP detected: 192.168.1.100
# Ready for device connections
```

### Step 3: Serve Web Applications

**Option A: Use Live Server (Recommended)**
```bash
# Install live-server globally
npm install -g live-server

# Terminal 1: Serve computer app
cd computer-app
live-server --port=3000 --host=0.0.0.0

# Terminal 2: Serve phone app  
cd phone-app
live-server --port=3001 --host=0.0.0.0
```

**Option B: Use Python HTTP Server**
```bash
# Terminal 1: Computer app
cd computer-app
python3 -m http.server 3000

# Terminal 2: Phone app
cd phone-app  
python3 -m http.server 3001
```

**Option C: Use Node.js serve**
```bash
# Install serve globally
npm install -g serve

# Terminal 1: Computer app
cd computer-app
serve -s . -l 3000

# Terminal 2: Phone app
cd phone-app
serve -s . -l 3001
```

### Step 4: Test the Applications

**On PC:**
1. Open `http://localhost:3000` in Chrome
2. Allow microphone permissions if prompted
3. Note the displayed IP address (e.g., `192.168.1.100`)
4. Click "Start Pairing" when ready

**On Phone:**
1. Open `http://PC_IP:3001` (e.g., `http://192.168.1.100:3001`) in mobile Chrome
2. Grant camera and microphone permissions
3. Use QR scanner or manual IP entry to connect
4. Test audio pairing and control commands

## 💻 Development Workflow

### Daily Development Routine

1. **Start Development Environment**
   ```bash
   # Terminal 1: WebSocket server
   npm start
   
   # Terminal 2: Computer app with hot reload
   cd computer-app && live-server --port=3000 --host=0.0.0.0
   
   # Terminal 3: Phone app with hot reload  
   cd phone-app && live-server --port=3001 --host=0.0.0.0
   ```

2. **Access Applications**
   - **PC**: `http://localhost:3000`
   - **Phone**: `http://PC_IP:3001` (use actual IP, not localhost)

3. **Development Loop**
   - Edit code in any file
   - Live-server auto-refreshes browsers
   - Test pairing and commands
   - Check browser console for errors

### Hot Reload Configuration

**VS Code Extensions (Recommended):**
- Live Server extension
- ES6 modules support
- Chrome DevTools integration

**VS Code Settings (.vscode/settings.json):**
```json
{
  "liveServer.settings.host": "0.0.0.0",
  "liveServer.settings.port": 3000,
  "liveServer.settings.donotShowInfoMsg": true,
  "liveServer.settings.CustomBrowser": "chrome"
}
```

## 🐛 Debugging Setup

### Browser DevTools Configuration

**Chrome DevTools Tips:**
```javascript
// Enable debug logging in console
localStorage.setItem('DEBUG_LEVEL', 'debug');

// Monitor WebSocket traffic
// DevTools → Network → WS → Select connection → Messages

// Audio debugging
// DevTools → Sources → Enable Web Audio debugging
```

**Useful DevTools Snippets:**
```javascript
// Check WebSocket connection status
console.log('WebSocket state:', wsClient.ws?.readyState);

// Monitor audio processing
console.log('Audio stats:', audioProcessor.getProcessingStats());

// Test network connectivity
fetch(`http://${computerIP}:8080/health`)
  .then(r => console.log('Server reachable'))
  .catch(e => console.log('Server error:', e));
```

### Debugging Common Issues

**WebSocket Connection Problems:**
```bash
# Check if server is running
curl http://192.168.1.100:8080/health

# Test WebSocket connection
wscat -c ws://192.168.1.100:8080
```

**Audio Issues:**
```javascript
// Test speaker output (computer)
const ctx = new AudioContext();
const osc = ctx.createOscillator();
osc.frequency.value = 15000; // Test frequency
osc.connect(ctx.destination);
osc.start();
setTimeout(() => osc.stop(), 1000);

// Test microphone input (phone)
navigator.mediaDevices.getUserMedia({audio: true})
  .then(stream => console.log('Mic access OK'))
  .catch(err => console.log('Mic error:', err));
```

**Network Debugging:**
```bash
# Find PC IP address
ipconfig | findstr IPv4          # Windows
ifconfig | grep "inet "          # macOS/Linux

# Test port accessibility
telnet 192.168.1.100 8080

# Check firewall
netstat -an | findstr 8080       # Windows
lsof -i :8080                    # macOS/Linux
```

## 📱 Mobile Development Tips

### Chrome Mobile DevTools

**Remote Debugging Setup:**
1. Enable "Developer options" on Android
2. Enable "USB debugging"
3. Connect phone to PC via USB
4. Open `chrome://inspect` on PC Chrome
5. Select mobile browser tab for debugging

**Wireless Debugging:**
1. Connect phone to same WiFi as PC
2. Access phone app via `http://PC_IP:3001`
3. Use Chrome DevTools remotely

### Mobile-Specific Testing

**Microphone Testing:**
```javascript
// Test microphone permissions and capabilities
navigator.mediaDevices.enumerateDevices()
  .then(devices => console.log('Audio devices:', devices.filter(d => d.kind === 'audioinput')));

// Test audio context on mobile
const audioContext = new (window.AudioContext || window.webkitAudioContext)();
console.log('Audio context state:', audioContext.state);
```

**Touch Event Testing:**
```javascript
// Test touch responsiveness
document.addEventListener('touchstart', (e) => {
  console.log('Touch detected:', e.touches.length);
}, { passive: true });
```

## 🔄 Testing Scenarios

### Basic Functionality Tests

**1. Network Connection Test**
```bash
# Checklist:
□ WebSocket server starts successfully
□ Computer app connects to server
□ Phone app can reach computer IP
□ QR code displays correctly
□ Manual IP entry works
```

**2. Audio Pairing Test**
```bash
# Checklist:
□ Computer generates audio signal
□ Phone detects microphone input
□ Token successfully transmitted
□ Pairing completes within timeout
□ Success notification appears
```

**3. Control Commands Test**
```bash
# Checklist:
□ Color change commands work
□ Spin animation triggers
□ Command latency < 200ms
□ Error handling for failed commands
□ Disconnect/reconnect works
```

### Advanced Testing Scenarios

**Network Resilience:**
- Disconnect/reconnect WiFi
- Switch between 2.4GHz and 5GHz
- Test with multiple devices
- Simulate network congestion

**Audio Environment Testing:**
- Quiet room vs noisy environment
- Different speaker volumes
- Various phone-to-speaker distances
- Different device orientations

**Edge Cases:**
- Battery optimization interference
- Background app switching
- Multiple browser tabs
- Incognito/private browsing mode

## 📊 Performance Monitoring

### Development Metrics

**Key Performance Indicators:**
```javascript
// Pairing performance
const pairingMetrics = {
  connectionTime: 1250,      // ms to establish WebSocket
  audioGenerationTime: 45,  // ms to generate token
  detectionTime: 2340,      // ms to detect and decode
  totalPairingTime: 3635    // ms end-to-end
};

// Command latency
const commandMetrics = {
  networkLatency: 12,       // ms WebSocket round-trip
  processingTime: 8,        // ms command processing
  executionTime: 25,        // ms DOM manipulation
  totalLatency: 45          // ms total command time
};
```

**Performance Monitoring Code:**
```javascript
// Add to both apps for monitoring
const performanceMonitor = {
  startTime: null,
  
  start(operation) {
    this.startTime = performance.now();
    console.log(`Starting ${operation}...`);
  },
  
  end(operation) {
    const duration = performance.now() - this.startTime;
    console.log(`${operation} completed in ${duration.toFixed(2)}ms`);
    
    // Log to server for analysis
    if (duration > PERFORMANCE_THRESHOLDS[operation]) {
      console.warn(`${operation} exceeded threshold: ${duration}ms`);
    }
  }
};
```

## 🔧 Development Tools

### Recommended VS Code Extensions
```json
{
  "recommendations": [
    "ms-vscode.live-server",
    "ms-vscode.vscode-json",
    "esbenp.prettier-vscode",
    "ms-vscode.vscode-chrome-debug",
    "formulahendry.auto-rename-tag"
  ]
}
```

### Package.json Scripts
```json
{
  "scripts": {
    "dev": "concurrently \"npm run server\" \"npm run computer\" \"npm run phone\"",
    "server": "node server/index.js",
    "computer": "cd computer-app && live-server --port=3000 --host=0.0.0.0",
    "phone": "cd phone-app && live-server --port=3001 --host=0.0.0.0",
    "test": "node test/integration-test.js",
    "lint": "eslint **/*.js",
    "format": "prettier --write **/*.{js,html,css}"
  }
}
```

### Development Dependencies
```json
{
  "devDependencies": {
    "concurrently": "^7.6.0",
    "live-server": "^1.2.2",
    "eslint": "^8.0.0",
    "prettier": "^2.8.0",
    "nodemon": "^2.0.20"
  }
}
```

## 🚀 Deployment Preparation

### Build Process
```bash
# Development build (with debugging)
npm run build:dev

# Production build (optimized)
npm run build:prod

# Test build locally
npm run serve:build
```

### Environment Configuration
```javascript
// config/development.js
export const CONFIG = {
  DEBUG: true,
  WEBSOCKET_URL: 'ws://localhost:8080',
  LOG_LEVEL: 'debug'
};

// config/production.js  
export const CONFIG = {
  DEBUG: false,
  WEBSOCKET_URL: 'wss://your-domain.com',
  LOG_LEVEL: 'error'
};
```

---

**This development setup ensures efficient two-device testing with hot reload, debugging tools, and performance monitoring for iterative development of the ultrasonic pairing system.**

