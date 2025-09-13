import WebSocket, { WebSocketServer } from 'ws';
import os from 'os';

// Configuration
const PORT = process.env.PORT || 8080;
const HOST = '0.0.0.0';

// Device management
const devices = new Map();
const sessions = new Map();

class UltrasonicServer {
  constructor() {
    this.wss = null;
    this.localIP = this.detectLocalIP();
  }

  // Detect local IP address for cross-device communication
  detectLocalIP() {
    const interfaces = os.networkInterfaces();
    
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name]) {
        // Skip internal (localhost) and non-IPv4 addresses
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
    
    // Fallback to common local IP
    return '192.168.1.100';
  }

  start() {
    this.wss = new WebSocketServer({ 
      port: PORT, 
      host: HOST 
    });

    console.log('🚀 Ultrasonic Pairing Server Starting...');
    console.log(`📡 WebSocket Server listening on ${HOST}:${PORT}`);
    console.log(`🌐 Local IP detected: ${this.localIP}`);
    console.log(`📱 Phone should connect to: ws://${this.localIP}:${PORT}`);
    console.log('');

    this.wss.on('connection', (ws, req) => {
      const connectionId = this.generateConnectionId();
      
      console.log(`🔌 New connection: ${connectionId} from ${req.socket.remoteAddress}`);
      
      // Initialize connection
      ws.connectionId = connectionId;
      ws.deviceType = null;
      ws.isAlive = true;
      
      // Handle messages
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleMessage(ws, message);
        } catch (error) {
          console.error(`❌ Invalid message from ${connectionId}:`, error.message);
          this.sendError(ws, 'INVALID_MESSAGE', 'Message must be valid JSON');
        }
      });

      // Handle connection close
      ws.on('close', () => {
        console.log(`🔌 Connection closed: ${connectionId}`);
        this.removeDevice(connectionId);
      });

      // Handle errors
      ws.on('error', (error) => {
        console.error(`❌ WebSocket error for ${connectionId}:`, error.message);
      });

      // Heartbeat
      ws.on('pong', () => {
        ws.isAlive = true;
      });
    });

    // Heartbeat interval
    setInterval(() => {
      this.wss.clients.forEach((ws) => {
        if (!ws.isAlive) {
          console.log(`💔 Terminating dead connection: ${ws.connectionId}`);
          return ws.terminate();
        }
        
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);

    console.log('✅ Server ready for connections!');
    console.log('📋 Next steps:');
    console.log('   1. Open computer app: http://localhost:3000');
    console.log(`   2. Open phone app: http://${this.localIP}:3001`);
    console.log('');
  }

  handleMessage(ws, message) {
    const { type, ...data } = message;
    
    console.log(`📨 Message from ${ws.connectionId}: ${type}`);
    
    switch (type) {
      case 'register':
        this.handleDeviceRegistration(ws, data);
        break;
        
      case 'ping':
        this.handlePing(ws, data);
        break;
        
      case 'start_pairing':
        this.handleStartPairing(ws, data);
        break;
        
      case 'token_detected':
        this.handleTokenDetected(ws, data);
        break;
        
      case 'command':
        this.handleCommand(ws, data);
        break;
        
      default:
        console.warn(`❓ Unknown message type: ${type}`);
        this.sendError(ws, 'UNKNOWN_MESSAGE_TYPE', `Unknown message type: ${type}`);
    }
  }

  handleDeviceRegistration(ws, data) {
    const { deviceType, capabilities } = data;
    
    if (!deviceType || !['computer', 'phone'].includes(deviceType)) {
      return this.sendError(ws, 'INVALID_DEVICE_TYPE', 'Device type must be "computer" or "phone"');
    }

    // Register device
    ws.deviceType = deviceType;
    devices.set(ws.connectionId, {
      ws,
      deviceType,
      capabilities: capabilities || {},
      connectedAt: Date.now()
    });

    console.log(`📱 ${deviceType} registered: ${ws.connectionId}`);
    
    // Send registration confirmation
    this.send(ws, {
      type: 'registered',
      connectionId: ws.connectionId,
      serverInfo: {
        version: '1.0.0',
        localIP: this.localIP,
        connectedDevices: devices.size
      }
    });

    // Notify about available devices
    this.broadcastDeviceList();
  }

  handlePing(ws, data) {
    this.send(ws, {
      type: 'pong',
      timestamp: Date.now(),
      serverTime: Date.now()
    });
  }

  handleStartPairing(ws, data) {
    if (ws.deviceType !== 'computer') {
      return this.sendError(ws, 'INVALID_DEVICE_TYPE', 'Only computers can start pairing');
    }

    const { sessionId } = data;
    console.log(`🎵 Pairing started by computer ${ws.connectionId}, session: ${sessionId}`);
    
    // Notify all phones about pairing opportunity
    this.broadcastToDeviceType('phone', {
      type: 'pairing_available',
      computerId: ws.connectionId,
      sessionId,
      timestamp: Date.now()
    });
  }

  handleTokenDetected(ws, data) {
    if (ws.deviceType !== 'phone') {
      return this.sendError(ws, 'INVALID_DEVICE_TYPE', 'Only phones can detect tokens');
    }

    const { sessionId, computerId } = data;
    console.log(`🔊 Token detected by phone ${ws.connectionId} for computer ${computerId}`);
    
    // Find the computer
    const computer = Array.from(devices.values()).find(
      device => device.deviceType === 'computer' && device.ws.connectionId === computerId
    );

    if (!computer) {
      return this.sendError(ws, 'COMPUTER_NOT_FOUND', 'Target computer not found');
    }

    // Create pairing session
    const pairingSession = {
      sessionId,
      computerId,
      phoneId: ws.connectionId,
      createdAt: Date.now()
    };
    
    sessions.set(sessionId, pairingSession);

    // Notify computer about pairing
    this.send(computer.ws, {
      type: 'device_paired',
      phoneId: ws.connectionId,
      sessionId,
      timestamp: Date.now()
    });

    // Confirm pairing to phone
    this.send(ws, {
      type: 'pairing_success',
      computerId,
      sessionId,
      timestamp: Date.now()
    });

    console.log(`✅ Pairing successful: Phone ${ws.connectionId} ↔ Computer ${computerId}`);
  }

  handleCommand(ws, data) {
    const { sessionId, command } = data;
    
    const session = sessions.get(sessionId);
    if (!session) {
      return this.sendError(ws, 'SESSION_NOT_FOUND', 'Invalid session ID');
    }

    // Route command to appropriate device
    let targetId;
    if (ws.connectionId === session.phoneId) {
      targetId = session.computerId;
    } else if (ws.connectionId === session.computerId) {
      targetId = session.phoneId;
    } else {
      return this.sendError(ws, 'UNAUTHORIZED', 'Not authorized for this session');
    }

    const targetDevice = devices.get(targetId);
    if (!targetDevice) {
      return this.sendError(ws, 'TARGET_NOT_FOUND', 'Target device not connected');
    }

    // Forward command
    this.send(targetDevice.ws, {
      type: 'command',
      sessionId,
      command,
      sender: ws.connectionId,
      timestamp: Date.now()
    });

    console.log(`🎮 Command forwarded: ${ws.connectionId} → ${targetId} (${command.action})`);
  }

  // Utility methods
  send(ws, message) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  sendError(ws, errorCode, message) {
    this.send(ws, {
      type: 'error',
      errorCode,
      message,
      timestamp: Date.now()
    });
  }

  broadcastToDeviceType(deviceType, message) {
    devices.forEach((device) => {
      if (device.deviceType === deviceType) {
        this.send(device.ws, message);
      }
    });
  }

  broadcastDeviceList() {
    const deviceList = Array.from(devices.values()).map(device => ({
      connectionId: device.ws.connectionId,
      deviceType: device.deviceType,
      connectedAt: device.connectedAt
    }));

    devices.forEach((device) => {
      this.send(device.ws, {
        type: 'device_list_updated',
        devices: deviceList,
        timestamp: Date.now()
      });
    });
  }

  removeDevice(connectionId) {
    devices.delete(connectionId);
    
    // Clean up sessions involving this device
    for (const [sessionId, session] of sessions) {
      if (session.computerId === connectionId || session.phoneId === connectionId) {
        console.log(`🧹 Cleaning up session: ${sessionId}`);
        sessions.delete(sessionId);
      }
    }
    
    this.broadcastDeviceList();
  }

  generateConnectionId() {
    return 'conn_' + Math.random().toString(36).substr(2, 9);
  }
}

// Start server
const server = new UltrasonicServer();
server.start();

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  server.wss.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});
