# Phase 1 Testing Guide

> Step-by-step testing instructions for cross-device connection foundation

## 🎯 **Phase 1 Success Criteria**

✅ **WebSocket server starts and detects local IP**  
✅ **Computer app displays network info and connection status**  
✅ **Phone app can connect via manual IP entry**  
✅ **Devices establish WebSocket connection**  
✅ **Both apps show connection status**  
✅ **Basic pairing simulation works**  
✅ **Control commands flow from phone to computer**  

## 🚀 **Testing Workflow**

### **Step 1: Start the WebSocket Server**

```bash
# In project root
npm install
npm start

# Expected output:
# 🚀 Ultrasonic Pairing Server Starting...
# 📡 WebSocket Server listening on 0.0.0.0:8080
# 🌐 Local IP detected: 192.168.1.100
# 📱 Phone should connect to: ws://192.168.1.100:8080
# ✅ Server ready for connections!
```

**✅ Verify:** Server starts without errors and displays your local IP address.

### **Step 2: Open Computer App**

```bash
# In a new terminal
cd computer-app
npx live-server --port=3000 --host=0.0.0.0 --no-browser

# Then open in Chrome:
# http://localhost:3000
```

**✅ Verify Computer App:**
- [ ] Network status panel shows detected IP address
- [ ] WebSocket URL is displayed correctly
- [ ] Connection status shows "Connected" (green dot)
- [ ] "Start Pairing" button is enabled
- [ ] QR code placeholder appears when clicked
- [ ] No JavaScript errors in console

### **Step 3: Open Phone App**

```bash
# In another terminal
cd phone-app
npx live-server --port=3001 --host=0.0.0.0 --no-browser

# Then open on phone:
# http://YOUR_PC_IP:3001  (e.g., http://192.168.1.100:3001)
```

**✅ Verify Phone App:**
- [ ] Connection setup screen appears
- [ ] "Enter IP Address" button works
- [ ] Manual connection form displays
- [ ] No JavaScript errors in mobile console

### **Step 4: Test Manual Connection**

**On Phone:**
1. Tap "Enter IP Address"
2. Enter your PC's IP (e.g., `192.168.1.100`)
3. Keep port as `8080`
4. Tap "Connect"

**✅ Verify Connection:**
- [ ] "Connecting..." screen appears
- [ ] Connection succeeds within 5 seconds
- [ ] Phone switches to "Ready for Pairing" screen
- [ ] Both devices show "Connected" status
- [ ] Server console shows both devices registered

### **Step 5: Test Simulated Pairing**

**On Computer:**
1. Click "Start Pairing"
2. Observe pairing status changes

**On Phone:**
1. Should automatically detect pairing signal
2. Wait 2 seconds for simulation
3. Should switch to control screen

**✅ Verify Pairing:**
- [ ] Computer shows "Broadcasting pairing signal..."
- [ ] Phone detects pairing availability
- [ ] Simulated audio detection works (2-second delay)
- [ ] Both devices confirm successful pairing
- [ ] Phone switches to control screen

### **Step 6: Test Control Commands**

**On Phone (Control Screen):**
1. Try color buttons: Red, Blue, Green, Yellow
2. Try Spin button
3. Try Reset button

**On Computer:**
1. Observe background color changes
2. Watch for spin animation
3. Check command latency display

**✅ Verify Control:**
- [ ] Color commands change computer background
- [ ] Spin animation triggers on computer
- [ ] Reset restores default appearance
- [ ] Latency is displayed (should be <100ms)
- [ ] Command feedback appears briefly
- [ ] Command log updates in real-time

## 🐛 **Troubleshooting**

### **Server Won't Start**
```bash
# Check if port 8080 is busy
lsof -i :8080  # macOS/Linux
netstat -an | findstr 8080  # Windows

# Try different port
PORT=8081 npm start
```

### **Computer App Connection Issues**
```bash
# Check WebSocket server is running
curl http://localhost:8080
# Should return: Cannot GET /

# Check firewall settings
# Allow Node.js or port 8080 through firewall
```

### **Phone Can't Connect**
```bash
# Verify same WiFi network
# Try pinging PC from phone browser:
# http://PC_IP:8080

# Common issues:
# - Wrong IP address
# - Firewall blocking connections
# - Different WiFi networks
# - AP isolation enabled on router
```

### **WebSocket Connection Drops**
```bash
# Check network stability
# Look for reconnection attempts in console
# Verify heartbeat messages (every 30 seconds)
```

## 📊 **Expected Performance**

### **Connection Times**
- WebSocket connection: <2 seconds
- Device registration: <1 second
- UI updates: <100ms

### **Pairing Simulation**
- Pairing detection: 2 seconds (simulated)
- Session establishment: <500ms
- Screen transitions: <300ms

### **Control Commands**
- Command transmission: <50ms
- Visual response: <100ms
- Total latency: <200ms

## 🔍 **Debug Information**

### **Browser Console Logs**

**Computer App:**
```
🖥️ Computer App initialized
🔍 Detecting local IP address...
🌐 IP detected via WebRTC: 192.168.1.100
📡 Connecting to WebSocket server...
✅ Connected to WebSocket server
📝 Registered with server: conn_abc123
🎵 Started pairing broadcast
📱 Device paired! Phone: conn_def456...
🎮 Command received: color
⚡ Command executed in 25.3ms
```

**Phone App:**
```
📱 Phone App initialized
🎤 Requesting microphone permission...
✅ Microphone permission granted
📡 Connecting to computer: ws://192.168.1.100:8080
✅ Connected to computer
📝 Registered with computer: conn_def456
🎵 Pairing available from computer: conn_abc123
🔊 Audio token detected (simulated)
✅ Pairing successful with computer: conn_abc123
🎮 Sending command: color {color: "red"}
```

**Server Console:**
```
🚀 Ultrasonic Pairing Server Starting...
🔌 New connection: conn_abc123 from ::ffff:192.168.1.100
📱 computer registered: conn_abc123
🔌 New connection: conn_def456 from ::ffff:192.168.1.150
📱 phone registered: conn_def456
🎵 Pairing started by computer conn_abc123, session: 1699123456789
🔊 Token detected by phone conn_def456 for computer conn_abc123
✅ Pairing successful: Phone conn_def456 ↔ Computer conn_abc123
🎮 Command forwarded: conn_def456 → conn_abc123 (color)
```

## ✅ **Phase 1 Complete Checklist**

- [ ] **WebSocket Server**: Starts successfully, detects IP, handles multiple connections
- [ ] **Computer App**: Connects to server, displays status, generates QR placeholder
- [ ] **Phone App**: Manual IP connection, mobile-optimized UI, connection management
- [ ] **Cross-Device Communication**: WebSocket messages flow bidirectionally
- [ ] **Device Registration**: Both devices register with correct types
- [ ] **Pairing Simulation**: Computer broadcasts, phone detects (simulated)
- [ ] **Control Commands**: Color changes, animations, reset functionality
- [ ] **Error Handling**: Connection failures, timeouts, disconnections
- [ ] **Network Discovery**: IP detection, connection info display
- [ ] **Performance**: Low latency, responsive UI, stable connections

## 🎉 **Success!**

If all tests pass, **Phase 1 is complete!** You now have:

✅ **Solid cross-device foundation**  
✅ **WebSocket communication working**  
✅ **UI for both computer and phone**  
✅ **Basic pairing flow (simulated)**  
✅ **Real-time control commands**  

**Next: Phase 2** will add real FSK audio generation and detection to replace the simulation.

