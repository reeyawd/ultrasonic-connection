# Network Configuration Guide

> Complete setup guide for cross-device ultrasonic pairing between PC and phone

## 🌐 Network Requirements

### Prerequisites
- **Same WiFi Network**: Both PC and phone must be connected to the same local network
- **Network Discovery**: Devices must be able to communicate on local network (no AP isolation)
- **Port Access**: WebSocket port (default 8080) must be accessible
- **Browser Support**: Chrome recommended for both devices

### Supported Network Types
✅ **Home WiFi Networks** - Full support
✅ **Office Networks** - Usually works (check firewall)
⚠️ **Public WiFi** - May have restrictions (try mobile hotspot)
❌ **Cellular Data** - Requires port forwarding/VPN (advanced)

## 🔧 Quick Setup Guide

### Method 1: QR Code Connection (Recommended)

**On PC:**
1. Open `computer-app/index.html` in Chrome
2. Note the IP address displayed in network status panel
3. Click "📱 Show QR Code" 
4. Keep QR code visible on screen

**On Phone:**
1. Open `phone-app/index.html` in mobile browser
2. Grant camera permission when prompted
3. Select "📱 Scan QR Code"
4. Point camera at PC's QR code
5. Connection will establish automatically

### Method 2: Manual IP Entry

**On PC:**
1. Open `computer-app/index.html` 
2. Find IP address in network status (e.g., `192.168.1.100`)
3. Note the port number (usually `8080`)

**On Phone:**
1. Open `phone-app/index.html`
2. Select "⌨️ Enter IP Address"
3. Enter PC's IP: `192.168.1.100`
4. Enter port: `8080`
5. Tap "Connect"

## 🔍 Finding Your PC's IP Address

### Automatic Detection (Built-in)
The computer app automatically detects and displays your local IP address in the network status panel.

### Manual Detection Methods

**Windows:**
```cmd
ipconfig | findstr "IPv4"
```

**macOS/Linux:**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

**Alternative (All Platforms):**
1. Open network settings
2. Look for "WiFi" or "Ethernet" connection details
3. Find "IPv4 Address" or "IP Address"

### Common IP Address Ranges
- `192.168.1.x` - Most home routers
- `192.168.0.x` - Alternative home range  
- `10.0.0.x` - Some routers and corporate networks
- `172.16.x.x` - Corporate networks

## 🚨 Troubleshooting

### Connection Failed Issues

**Problem: "Connection Failed" Error**
```
Possible Causes:
1. Devices on different networks
2. Firewall blocking port 8080
3. Incorrect IP address
4. WebSocket server not running
```

**Solutions:**
1. **Verify Same Network**
   ```bash
   # On PC and phone, check network name matches
   # Both should show same WiFi SSID
   ```

2. **Check Firewall Settings**
   ```
   Windows: Allow "Node.js" or "Chrome" through Windows Defender
   macOS: System Preferences → Security → Firewall → Options
   Router: Check if "AP Isolation" is disabled
   ```

3. **Test Network Connectivity**
   ```bash
   # On phone, try accessing: http://PC_IP:8080
   # Should see WebSocket server info or error page
   ```

**Problem: "Network Unreachable" Error**
- Check WiFi connection on both devices
- Restart router if needed
- Try different WiFi network (mobile hotspot)

**Problem: QR Code Not Scanning**
- Ensure adequate lighting
- Clean phone camera lens
- Try manual IP entry instead
- Check camera permissions

### Audio Detection Issues

**Problem: "No Audio Token Detected"**
```
Audio-Specific Troubleshooting:
1. Increase speaker volume on PC
2. Move phone closer to PC speakers (1-3 feet optimal)
3. Reduce background noise
4. Check frequency compatibility (some speakers can't produce 15-16kHz)
```

**Solution: Test Audio Setup**
1. Use online tone generator to test PC speakers at 15-16kHz
2. Use spectrum analyzer app on phone to verify audio reception
3. Try alternative frequency ranges in config

### Performance Issues

**Problem: High Latency/Slow Response**
```bash
# Check network latency
ping PC_IP_ADDRESS

# Should show <10ms for local network
```

**Solutions:**
- Use 5GHz WiFi instead of 2.4GHz
- Move closer to router
- Reduce network congestion (pause other downloads)

## ⚙️ Advanced Configuration

### Custom Port Configuration

**If port 8080 is busy:**

1. **Update Computer Config:**
   ```javascript
   // In src/utils/config.js
   export const CONFIG = {
     WEBSOCKET: {
       PORT: 8081, // Changed from 8080
       // ... rest of config
     }
   };
   ```

2. **Update Phone Connection:**
   ```
   Manual entry: 192.168.1.100:8081
   ```

### Network Discovery Options

**Option 1: mDNS/Bonjour (Future Enhancement)**
```javascript
// Automatic service discovery
const service = {
  name: 'ultrasonic-pairing',
  type: '_ws._tcp',
  port: 8080
};
```

**Option 2: Broadcast Discovery**
```javascript
// UDP broadcast for device discovery
const broadcastMessage = {
  type: 'ultrasonic-server',
  ip: '192.168.1.100',
  port: 8080
};
```

### Firewall Configuration

**Windows Defender Firewall:**
1. Open "Windows Security" → "Firewall & network protection"
2. Click "Allow an app through firewall"
3. Add Chrome/Node.js to allowed apps
4. Enable for "Private networks"

**macOS Firewall:**
1. System Preferences → Security & Privacy → Firewall
2. Click "Firewall Options"
3. Add Chrome to allowed applications

**Router Configuration:**
- Disable "AP Isolation" / "Client Isolation"
- Enable "Local Network Access"
- Check if "Guest Network" has restrictions

## 🌍 Network Diagrams

### Local WiFi Network Setup
```
Router (192.168.1.1)
├── PC (192.168.1.100:8080) ← WebSocket Server
└── Phone (192.168.1.150) ← WebSocket Client
    
✅ Both on same subnet
✅ Can communicate directly
```

### Public WiFi with Restrictions
```
Public Router
├── PC (10.0.0.45) ← Isolated
└── Phone (10.0.0.67) ← Isolated

❌ AP Isolation enabled
❌ Direct communication blocked
```

**Solution for Public WiFi:**
1. Use mobile hotspot from phone
2. Connect PC to phone's hotspot
3. Run pairing on hotspot network

### Corporate Network
```
Corporate Network (172.16.x.x)
├── PC (172.16.10.100)
└── Phone (172.16.10.150)

⚠️ May have firewall restrictions
⚠️ Port blocking possible
```

**Corporate Network Solutions:**
1. Use alternative port (try 8081, 9090)
2. Request IT to allow WebSocket traffic
3. Use mobile hotspot as fallback

## 📊 Network Testing Tools

### Built-in Network Diagnostics

**Computer App:**
- Network status panel shows current IP and connection info
- Connection quality indicators
- Automatic IP detection with fallback options

**Phone App:**
- Connection setup wizard with multiple methods
- Network reachability testing
- Error messages with specific troubleshooting steps

### External Testing Tools

**Network Connectivity:**
```bash
# Test if port is accessible
telnet PC_IP 8080

# Test network latency
ping PC_IP

# Scan for open ports
nmap -p 8080 PC_IP
```

**Audio Testing:**
- Online tone generator: `onlinetonegenerator.com`
- Spectrum analyzer apps for mobile
- Chrome DevTools → Sources → Audio context debugging

### Development/Debug Mode

**Enable Debug Logging:**
```javascript
// In config.js
DEBUG: {
  LOG_LEVEL: 'debug',
  NETWORK_DIAGNOSTICS: true,
  AUDIO_VISUALIZATION: true
}
```

**Network Quality Monitoring:**
```javascript
// Real-time connection quality
{
  "latency": 12,          // ms
  "packetLoss": 0.01,     // 1%
  "bandwidth": "excellent",
  "signalStrength": -45   // dBm
}
```

## 🔒 Security Considerations

### Local Network Security
- WebSocket connections are unencrypted (local network only)
- Session tokens provide basic validation
- Rate limiting prevents command flooding

### Production Deployment
```javascript
// For HTTPS/WSS in production
const CONFIG = {
  WEBSOCKET: {
    SECURE: true,      // Use WSS instead of WS
    CERT_PATH: '/path/to/cert.pem',
    KEY_PATH: '/path/to/key.pem'
  }
};
```

### Privacy
- No data sent to external servers
- All communication stays on local network
- Audio tokens are ephemeral (not stored)

---

**This guide covers the essential network setup for reliable cross-device ultrasonic pairing. Follow the Quick Setup Guide first, then refer to troubleshooting sections if needed.**

