# Data Over Sound Pairing - POC

> Seamless device pairing through ultrasonic audio transmission using only web technologies

## 🎯 Quick Start

1. **Setup Network**: Ensure both PC and phone are on same WiFi network
2. **Start Server**: Run WebSocket server on PC (`npm start`)
3. **Open Computer App**: Launch `computer-app/index.html` in Chrome → Note IP address
4. **Connect Phone**: Open phone app, scan QR code or enter PC's IP address
5. **Pair via Audio**: Click "Start Pairing" → Phone detects ultrasonic token automatically
6. **Control**: Use phone buttons to control computer display in real-time

## 🏗️ Architecture

```
PC (192.168.1.100)              Phone (192.168.1.150)
┌─────────────────────┐         ┌─────────────────────┐
│ Computer Browser    │         │ Phone Browser       │
│ :3000               │         │ (connects to PC)    │
│                     │         │                     │
│ WebSocket Server    │◄────────┤ WebSocket Client    │
│ :8080              │ WiFi    │                     │
│                     │         │                     │
│ 🔊 Audio Signal     │─ ─ ─ ─ ─│ 🎤 Microphone      │
└─────────────────────┘   Air   └─────────────────────┘

Flow:
1. Phone connects to PC via WebSocket (192.168.1.100:8080)
2. PC generates and broadcasts ultrasonic audio token
3. Phone detects and decodes audio token via microphone
4. Devices establish pairing session for real-time control
5. Phone sends control commands to PC via WebSocket
```

## 🔧 Tech Stack

- **Frontend**: Vanilla JS + Web Audio API + WebSockets
- **Backend**: Node.js + Express + WebSocket server  
- **Protocol**: 2-FSK audio encoding (18kHz/19kHz)
- **Browsers**: Chrome Desktop + Chrome/Safari Mobile

## 📁 Project Structure

```
/
├── README.md                    # This file
├── docs/                        # Detailed documentation
│   ├── ARCHITECTURE.md          # System design
│   ├── REQUIREMENTS.md          # Functional requirements  
│   └── api/
│       ├── audio-protocol.md    # Audio encoding specs
│       └── websocket-api.md     # WebSocket message format
├── computer-app/                # Computer-side web app
│   ├── index.html
│   ├── src/
│   │   ├── audio/              # Audio generation
│   │   ├── websocket/          # Connection handling  
│   │   └── ui/                 # Visual controls
├── phone-app/                   # Phone-side web app  
│   ├── index.html
│   ├── src/
│   │   ├── audio/              # Audio detection
│   │   ├── websocket/          # Connection handling
│   │   └── ui/                 # Control interface
└── server/                      # WebSocket server
    ├── index.js
    └── src/
        ├── session-manager.js   # Pairing sessions
        └── message-router.js    # Device communication
```

## 🚀 Development Workflow

### Phase 1: Audio Engine
- [ ] Implement FSK encoder (computer)
- [ ] Implement FSK decoder (phone)
- [ ] Test token transmission

### Phase 2: Connection Infrastructure  
- [ ] WebSocket server setup
- [ ] Device pairing logic
- [ ] Message routing

### Phase 3: Demo Interface
- [ ] Control buttons (phone)
- [ ] Visual responses (computer)  
- [ ] Error handling

## 🎮 Demo Commands

| Phone Button | Computer Response |
|-------------|------------------|
| Red | Background → Red |
| Blue | Background → Blue |  
| Spin | CSS rotation animation |

## 📚 Documentation

### Core Specifications
- `audio_protocol_spec.md` - FSK audio encoding and token format
- `websocket_api_spec.md` - Cross-device WebSocket message protocols  
- `computer_implementation.md` - PC-side app with network discovery and QR codes
- `phone_implementation.md` - Mobile app with FSK decoder and connection setup

### Setup & Configuration
- `network_configuration.md` - Cross-device WiFi setup and troubleshooting
- `development_setup.md` - Two-device testing workflow and debugging
- `README.md` - This overview and quick start guide

### Key Implementation Features
- **QR Code Connection**: Instant setup by scanning computer's QR code
- **Network Auto-Discovery**: Automatic IP detection and WebSocket setup
- **Real-time Audio Processing**: Low-latency FSK encoding/decoding
- **Cross-Device Control**: WebSocket-based command transmission

## 📋 Requirements

### Hardware
- **PC**: Computer with speakers (15-16kHz capability recommended)
- **Phone**: Mobile device with microphone and camera (for QR scanning)
- **Network**: Both devices on same WiFi network

### Software  
- **Browsers**: Chrome (desktop & mobile) for best compatibility
- **Permissions**: Microphone (phone), camera (phone, for QR), audio (PC)
- **Ports**: 8080 (WebSocket), 3000 (computer app), 3001 (phone app)

### Environment
- **Audio**: Quiet room recommended for reliable detection
- **Distance**: 0.5-3 meters between PC speakers and phone microphone
- **Network**: Local WiFi with device-to-device communication enabled

## 🛠️ Cross-Device Development

```bash
# 1. Start WebSocket server on PC
npm install && npm start

# 2. Serve computer app (PC access)
cd computer-app && npx live-server --port=3000 --host=0.0.0.0

# 3. Serve phone app (cross-device access)
cd phone-app && npx live-server --port=3001 --host=0.0.0.0

# 4. Access applications
# PC: http://localhost:3000
# Phone: http://PC_IP_ADDRESS:3001 (e.g., http://192.168.1.100:3001)
```

### Network Requirements
- **Same WiFi**: Both devices must be on the same local network
- **Firewall**: Allow ports 8080 (WebSocket), 3000 (computer app), 3001 (phone app)
- **Browser**: Chrome recommended for optimal Web Audio API support

## 📊 Success Metrics

- ✅ Pairing time: <3 seconds
- ✅ Success rate: >90% in quiet room
- ✅ Control latency: <250ms
- ✅ Zero manual input required

---

*For detailed implementation guides, see `/docs/` directory*