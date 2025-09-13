# WebSocket API Specification

> Message formats and protocols for cross-device pairing and control communication

## 🌐 Network Architecture

```
PC (Server + Computer App)     Phone (Client App)
┌─────────────────────────┐   ┌─────────────────────┐
│ WebSocket Server        │   │ WebSocket Client    │
│ ├─ Device Registry      │◄──┤ ├─ Connection Mgmt  │
│ ├─ Session Manager      │   │ ├─ Command Sender   │
│ ├─ Message Router       │   │ └─ Auto Discovery   │
│ └─ Computer App Client  │   └─────────────────────┘
└─────────────────────────┘
        192.168.1.100:8080
```

## 🔌 Connection Establishment

### 1. WebSocket Server Discovery

**Method A: QR Code (Recommended)**
```javascript
// PC generates QR code containing connection info
const connectionInfo = {
  url: 'ws://192.168.1.100:8080',
  serverVersion: '1.0.0',
  timestamp: Date.now()
};
// QR contains: JSON.stringify(connectionInfo)
```

**Method B: Auto-Discovery via mDNS/Broadcast**
```javascript
// PC broadcasts presence on local network
const broadcastMessage = {
  type: 'ultrasonic-pairing-server',
  ip: '192.168.1.100',
  port: 8080,
  version: '1.0.0'
};
```

**Method C: Manual IP Entry**
```javascript
// Phone app allows manual input
const manualConnection = {
  ip: '192.168.1.100',  // User enters PC's IP
  port: 8080           // Default or custom port
};
```

### 2. Initial WebSocket Connection

**Phone → Server (Connection Request)**
```json
{
  "type": "connect",
  "deviceType": "phone",
  "userAgent": "Mozilla/5.0...",
  "capabilities": {
    "audio": {
      "microphone": true,
      "sampleRate": 44100,
      "browserSupport": "chrome-mobile"
    }
  },
  "timestamp": 1640995200000
}
```

**Server → Phone (Connection Acknowledged)**
```json
{
  "type": "connected",
  "connectionId": "phone_abc123",
  "serverInfo": {
    "version": "1.0.0",
    "maxClients": 10,
    "uptime": 3600
  },
  "timestamp": 1640995200001
}
```

**Computer → Server (Registration)**
```json
{
  "type": "register",
  "deviceType": "computer",
  "capabilities": {
    "audio": {
      "speakers": true,
      "sampleRate": 44100,
      "browserSupport": "chrome-desktop"
    },
    "display": {
      "screen": true,
      "resolution": "1920x1080"
    }
  },
  "timestamp": 1640995200000
}
```

**Server → Computer (Registration Confirmed)**
```json
{
  "type": "registered",
  "connectionId": "computer_xyz789",
  "status": "ready_for_pairing",
  "timestamp": 1640995200001
}
```

## 🎵 Audio Pairing Flow

### 1. Pairing Initiation

**Computer → Server (Start Pairing)**
```json
{
  "type": "start_pairing",
  "sessionId": 734892,
  "connectionId": "computer_xyz789",
  "audioConfig": {
    "frequencies": [15000, 16000],
    "bitDuration": 100,
    "tokenLength": 36
  },
  "timestamp": 1640995200000
}
```

**Server → All Phones (Pairing Available)**
```json
{
  "type": "pairing_available",
  "computerId": "computer_xyz789",
  "sessionId": 734892,
  "audioConfig": {
    "frequencies": [15000, 16000],
    "bitDuration": 100,
    "expectedDuration": 3600
  },
  "timestamp": 1640995200001
}
```

### 2. Token Detection

**Phone → Server (Token Detected)**
```json
{
  "type": "token_detected",
  "sessionId": 734892,
  "phoneConnectionId": "phone_abc123",
  "detectionTime": 2340,
  "audioQuality": {
    "signalStrength": 0.85,
    "noiseFloor": 0.02,
    "confidence": 0.92
  },
  "timestamp": 1640995202340
}
```

**Server → Computer (Pairing Request)**
```json
{
  "type": "pairing_request",
  "phoneConnectionId": "phone_abc123",
  "sessionId": 734892,
  "phoneInfo": {
    "userAgent": "Chrome Mobile",
    "detectionTime": 2340,
    "audioQuality": 0.92
  },
  "timestamp": 1640995202341
}
```

### 3. Pairing Confirmation

**Computer → Server (Confirm Pairing)**
```json
{
  "type": "confirm_pairing",
  "sessionId": 734892,
  "phoneConnectionId": "phone_abc123",
  "computerConnectionId": "computer_xyz789",
  "approved": true,
  "timestamp": 1640995202500
}
```

**Server → Both Devices (Pairing Success)**
```json
{
  "type": "pairing_success",
  "sessionId": 734892,
  "pairedDevices": {
    "computer": "computer_xyz789",
    "phone": "phone_abc123"
  },
  "controlSession": "session_def456",
  "timestamp": 1640995202501
}
```

## 🎮 Control Commands

### 1. Command Structure

**Base Command Format**
```json
{
  "type": "command",
  "controlSession": "session_def456",
  "sender": "phone_abc123",
  "target": "computer_xyz789",
  "command": {
    "action": "color_change",
    "parameters": { "color": "red" },
    "commandId": "cmd_789"
  },
  "timestamp": 1640995203000
}
```

### 2. Supported Commands

**Color Change Command**
```json
{
  "action": "color_change",
  "parameters": {
    "color": "red",        // "red", "blue", "green", "yellow", "purple", "orange"
    "transition": "fast"   // "instant", "fast", "smooth"
  }
}
```

**Spin Animation Command**
```json
{
  "action": "spin_animation",
  "parameters": {
    "duration": 2000,     // milliseconds
    "direction": "clockwise",
    "speed": "normal"     // "slow", "normal", "fast"
  }
}
```

**Reset Command**
```json
{
  "action": "reset",
  "parameters": {
    "resetType": "all"    // "all", "color", "animation"
  }
}
```

**Custom Command (Extensible)**
```json
{
  "action": "custom",
  "parameters": {
    "type": "background_image",
    "url": "https://example.com/image.jpg",
    "effect": "fade"
  }
}
```

### 3. Command Response

**Computer → Server (Command Executed)**
```json
{
  "type": "command_response",
  "controlSession": "session_def456",
  "commandId": "cmd_789",
  "sender": "computer_xyz789",
  "target": "phone_abc123",
  "result": {
    "status": "success",
    "executionTime": 45,   // milliseconds
    "currentState": {
      "backgroundColor": "red",
      "animation": "none"
    }
  },
  "timestamp": 1640995203045
}
```

**Error Response**
```json
{
  "type": "command_response",
  "controlSession": "session_def456",
  "commandId": "cmd_789",
  "result": {
    "status": "error",
    "error": "invalid_color",
    "message": "Color 'purple-ish' not supported",
    "supportedColors": ["red", "blue", "green", "yellow", "purple", "orange"]
  },
  "timestamp": 1640995203001
}
```

## 🔄 Connection Management

### 1. Heartbeat & Keep-Alive

**Bi-directional Ping/Pong**
```json
{
  "type": "ping",
  "connectionId": "phone_abc123",
  "timestamp": 1640995204000
}
```

```json
{
  "type": "pong", 
  "connectionId": "phone_abc123",
  "serverTime": 1640995204001,
  "timestamp": 1640995204001
}
```

### 2. Disconnection Handling

**Graceful Disconnect**
```json
{
  "type": "disconnect",
  "connectionId": "phone_abc123",
  "reason": "user_initiated",
  "timestamp": 1640995205000
}
```

**Connection Lost Notification**
```json
{
  "type": "connection_lost",
  "lostDevice": "phone_abc123",
  "controlSession": "session_def456",
  "reason": "timeout",
  "lastSeen": 1640995204500,
  "timestamp": 1640995215000
}
```

### 3. Reconnection Protocol

**Reconnection Attempt**
```json
{
  "type": "reconnect",
  "previousConnectionId": "phone_abc123",
  "controlSession": "session_def456",
  "deviceFingerprint": "chrome_mobile_android_12",
  "timestamp": 1640995220000
}
```

**Reconnection Success**
```json
{
  "type": "reconnect_success",
  "newConnectionId": "phone_def456",
  "restoredSession": "session_def456",
  "pairedDevice": "computer_xyz789",
  "timestamp": 1640995220001
}
```

## 🚨 Error Handling

### 1. Error Message Format

```json
{
  "type": "error",
  "errorCode": "PAIRING_TIMEOUT",
  "message": "No audio token detected within timeout period",
  "details": {
    "sessionId": 734892,
    "timeout": 8000,
    "elapsed": 8001
  },
  "recovery": {
    "suggested": "retry_pairing",
    "automatic": false
  },
  "timestamp": 1640995208001
}
```

### 2. Common Error Codes

**Connection Errors**
- `CONNECTION_REFUSED` - Server not reachable
- `INVALID_DEVICE_TYPE` - Unknown device type
- `VERSION_MISMATCH` - Incompatible protocol versions

**Pairing Errors**
- `PAIRING_TIMEOUT` - Audio detection timeout
- `INVALID_TOKEN` - Malformed or corrupted audio token  
- `SESSION_EXPIRED` - Session ID no longer valid
- `ALREADY_PAIRED` - Device already has active pairing

**Command Errors**
- `COMMAND_INVALID` - Malformed command structure
- `COMMAND_UNSUPPORTED` - Unknown command action
- `EXECUTION_FAILED` - Command execution error
- `SESSION_INVALID` - Control session not found

## 🔒 Security Considerations

### 1. Session Security

**Session Token Validation**
```json
{
  "type": "validate_session",
  "sessionId": 734892,
  "timestamp": 1640995200000,
  "checksum": "a1b2c3d4e5f6"  // CRC of sessionId + timestamp
}
```

### 2. Rate Limiting

**Command Rate Limits**
- Maximum 10 commands per second per device
- Burst allowance: 20 commands in 2 seconds
- Cooldown: 5 seconds after burst limit hit

**Connection Limits**
- Maximum 5 pairing attempts per minute
- Maximum 2 simultaneous control sessions per computer

## 📊 Performance Metrics

### 1. Latency Tracking

**Command Latency Measurement**
```json
{
  "type": "performance_metric",
  "metric": "command_latency",
  "value": 45,              // milliseconds
  "details": {
    "networkTime": 12,
    "processingTime": 8,
    "executionTime": 25
  },
  "timestamp": 1640995203045
}
```

### 2. Audio Quality Metrics

**Detection Quality Report**
```json
{
  "type": "audio_quality_report",
  "sessionId": 734892,
  "metrics": {
    "signalToNoise": 18.5,    // dB
    "detectionAccuracy": 0.96,
    "bitErrorRate": 0.02,
    "frequencyDrift": 45      // Hz
  },
  "timestamp": 1640995202340
}
```

## 🔧 Implementation Notes

### 1. Message Ordering
- All messages include monotonic timestamps
- Commands are processed in timestamp order
- Duplicate messages (same timestamp + commandId) are ignored

### 2. Cross-Device Considerations
- IP address changes handled via reconnection protocol
- Network switching (WiFi → cellular) triggers automatic reconnect
- QR code connection preferred for initial setup

### 3. Browser Compatibility
- Chrome Desktop/Mobile: Full support
- Safari Mobile: Limited (no echo cancellation control)
- Firefox: Fallback mode (reduced audio quality)

---

**This specification enables reliable cross-device communication for the ultrasonic pairing system with robust error handling and performance optimization.**

