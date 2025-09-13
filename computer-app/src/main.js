// Computer App - Main Entry Point
// Coordinates all subsystems for cross-device ultrasonic pairing

import { WebSocketClient } from './websocket-client.js';
import { NetworkDiscovery } from './network-discovery.js';

class ComputerApp {
    constructor() {
        this.wsClient = new WebSocketClient();
        this.networkDiscovery = new NetworkDiscovery();
        
        // App state
        this.isConnected = false;
        this.isPairing = false;
        this.connectedDevices = new Map();
        this.currentSession = null;
        
        // UI elements
        this.elements = this.getUIElements();
        
        console.log('🖥️ Computer App initialized');
    }

    getUIElements() {
        return {
            // Status indicators
            serverStatus: document.getElementById('serverStatus'),
            localIP: document.getElementById('localIP'),
            websocketURL: document.getElementById('websocketURL'),
            deviceCount: document.getElementById('deviceCount'),
            
            // Buttons
            showQRBtn: document.getElementById('showQRBtn'),
            copyURLBtn: document.getElementById('copyURLBtn'),
            copyPhoneURLBtn: document.getElementById('copyPhoneURLBtn'),
            startPairingBtn: document.getElementById('startPairingBtn'),
            stopPairingBtn: document.getElementById('stopPairingBtn'),
            
            // Status areas
            pairingStatus: document.getElementById('pairingStatus'),
            deviceList: document.getElementById('deviceList'),
            demoDisplay: document.getElementById('demoDisplay'),
            logEntries: document.getElementById('logEntries'),
            
            // Modal
            qrModal: document.getElementById('qrModal'),
            closeQRModal: document.getElementById('closeQRModal'),
            qrCodeContainer: document.getElementById('qrCodeContainer'),
            manualConnectionURL: document.getElementById('manualConnectionURL')
        };
    }

    async initialize() {
        try {
            this.log('🚀 Initializing computer app...', 'info');
            
            // Initialize network discovery
            await this.networkDiscovery.initialize();
            const connectionInfo = this.networkDiscovery.getConnectionInfo();
            
            this.updateNetworkStatus(connectionInfo);
            this.log(`📡 Local IP detected: ${connectionInfo.ip}`, 'info');
            
            // Setup WebSocket client
            this.setupWebSocketEvents();
            
            // Setup UI event handlers
            this.setupUIEvents();
            
            // Connect to WebSocket server
            await this.connectToServer();
            
            this.log('✅ Computer app ready for pairing', 'success');
            
        } catch (error) {
            this.log(`❌ Initialization failed: ${error.message}`, 'error');
            console.error('Initialization error:', error);
        }
    }

    setupWebSocketEvents() {
        this.wsClient.addEventListener('connected', () => this.handleWebSocketConnected());
        this.wsClient.addEventListener('disconnected', () => this.handleWebSocketDisconnected());
        this.wsClient.addEventListener('registered', (event) => this.handleRegistered(event.detail));
        this.wsClient.addEventListener('device_paired', (event) => this.handleDevicePaired(event.detail));
        this.wsClient.addEventListener('command', (event) => this.handleCommand(event.detail));
        this.wsClient.addEventListener('device_list_updated', (event) => this.handleDeviceListUpdated(event.detail));
        this.wsClient.addEventListener('error', (event) => this.handleWebSocketError(event.detail || event));
    }

    handleRegistered(data) {
        const { serverInfo } = data || {};
        if (serverInfo?.localIP) {
            const info = this.networkDiscovery.getConnectionInfo();
            const corrected = {
                ...info,
                ip: serverInfo.localIP,
                url: `ws://${serverInfo.localIP}:${info.port}`
            };
            this.updateNetworkStatus(corrected);
            this.log(`🌐 Server-reported IP: ${serverInfo.localIP}`, 'info');
        }
    }

    setupUIEvents() {
        // QR Code modal
        this.elements.showQRBtn.addEventListener('click', () => this.showQRModal());
        this.elements.closeQRModal.addEventListener('click', () => this.hideQRModal());
        this.elements.qrModal.addEventListener('click', (e) => {
            if (e.target === this.elements.qrModal) this.hideQRModal();
        });
        
        // Copy URL
        this.elements.copyURLBtn.addEventListener('click', () => this.copyConnectionURL());
        this.elements.copyPhoneURLBtn.addEventListener('click', () => this.copyPhoneAppURL());
        
        // Pairing controls
        this.elements.startPairingBtn.addEventListener('click', () => this.startPairing());
        this.elements.stopPairingBtn.addEventListener('click', () => this.stopPairing());
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.hideQRModal();
            if (e.key === ' ' && !this.isPairing) this.startPairing();
        });
    }

    async connectToServer() {
        const connectionInfo = this.networkDiscovery.getConnectionInfo();
        const wsURL = `ws://localhost:8080`; // Connect to local server
        
        this.log('📡 Connecting to WebSocket server...', 'info');
        this.updateConnectionStatus('connecting');
        
        try {
            await this.wsClient.connect(wsURL);
        } catch (error) {
            this.log(`❌ Connection failed: ${error.message}`, 'error');
            this.updateConnectionStatus('offline');
        }
    }

    handleWebSocketConnected() {
        this.isConnected = true;
        this.updateConnectionStatus('online');
        this.enableControls(true);
        this.log('✅ Connected to WebSocket server', 'success');
        
        // Register as computer device
        this.wsClient.send({
            type: 'register',
            deviceType: 'computer',
            capabilities: {
                audio: { speakers: true, sampleRate: 44100 },
                display: { screen: true }
            }
        });
    }

    handleWebSocketDisconnected() {
        this.isConnected = false;
        this.updateConnectionStatus('offline');
        this.enableControls(false);
        this.log('❌ Disconnected from WebSocket server', 'warning');
    }

    handleDevicePaired(data) {
        const { phoneId, sessionId } = data;
        this.currentSession = sessionId;
        this.log(`📱 Device paired! Phone: ${phoneId.substr(0, 8)}...`, 'success');
        
        // Update pairing status
        this.elements.pairingStatus.innerHTML = `
            <p class="success">✅ Successfully paired with phone!</p>
            <p>Session ID: ${sessionId}</p>
            <p>Ready to receive commands</p>
        `;
        
        this.stopPairing();
    }

    handleCommand(data) {
        const { command, sender, sessionId } = data;
        
        if (sessionId !== this.currentSession) {
            this.log(`⚠️ Command from unknown session: ${sessionId}`, 'warning');
            return;
        }
        
        this.log(`🎮 Command received: ${command.action}`, 'info');
        this.executeCommand(command);
    }

    handleDeviceListUpdated(data) {
        const { devices } = data;
        this.updateDeviceList(devices);
        this.elements.deviceCount.textContent = devices.length;
    }

    handleWebSocketError(error) {
        this.log(`❌ WebSocket error: ${error.message}`, 'error');
    }

    executeCommand(command) {
        const startTime = performance.now();
        
        switch (command.action) {
            case 'color':
                this.changeBackgroundColor(command.parameters.color);
                break;
                
            case 'spin':
                this.triggerSpinAnimation();
                break;
                
            case 'reset':
                this.resetDemo();
                break;
                
            default:
                this.log(`❓ Unknown command: ${command.action}`, 'warning');
                return;
        }
        
        const latency = performance.now() - startTime;
        this.log(`⚡ Command executed in ${latency.toFixed(1)}ms`, 'info');
        
        // Show command feedback
        this.showCommandFeedback(command, latency);
    }

    changeBackgroundColor(color) {
        document.body.style.backgroundColor = color;
        this.elements.demoDisplay.style.backgroundColor = color;
        this.elements.demoDisplay.querySelector('.demo-content').textContent = 
            `Background changed to ${color}`;
    }

    triggerSpinAnimation() {
        this.elements.demoDisplay.style.animation = 'none';
        this.elements.demoDisplay.offsetHeight; // Trigger reflow
        this.elements.demoDisplay.style.animation = 'spin 2s linear';
        this.elements.demoDisplay.querySelector('.demo-content').textContent = 
            'Spinning animation active!';
        
        setTimeout(() => {
            this.elements.demoDisplay.style.animation = '';
        }, 2000);
    }

    resetDemo() {
        document.body.style.backgroundColor = '';
        this.elements.demoDisplay.style.backgroundColor = '';
        this.elements.demoDisplay.style.animation = '';
        this.elements.demoDisplay.querySelector('.demo-content').textContent = 
            'Demo reset to default';
    }

    showCommandFeedback(command, latency) {
        // Create feedback element
        const feedback = document.createElement('div');
        feedback.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 12px 16px;
            border-radius: 6px;
            font-family: monospace;
            font-size: 14px;
            z-index: 999;
            transition: opacity 0.3s ease;
        `;
        
        feedback.innerHTML = `
            <div>Command: ${command.action}</div>
            <div>Latency: ${latency.toFixed(1)}ms</div>
        `;
        
        document.body.appendChild(feedback);
        
        // Auto-remove after 2 seconds
        setTimeout(() => {
            feedback.style.opacity = '0';
            setTimeout(() => feedback.remove(), 300);
        }, 2000);
    }

    async startPairing() {
        if (!this.isConnected) {
            this.log('❌ Cannot start pairing - not connected to server', 'error');
            return;
        }
        
        this.isPairing = true;
        this.currentSession = Date.now(); // Simple session ID for Phase 1
        
        this.elements.startPairingBtn.style.display = 'none';
        this.elements.stopPairingBtn.style.display = 'inline-block';
        
        this.elements.pairingStatus.innerHTML = `
            <p class="active">🎵 Broadcasting pairing signal...</p>
            <p>Listening for nearby devices...</p>
            <p>Session: ${this.currentSession}</p>
        `;
        this.elements.pairingStatus.classList.add('active');
        
        // Send pairing start message
        this.wsClient.send({
            type: 'start_pairing',
            sessionId: this.currentSession
        });
        
        this.log('🎵 Started pairing broadcast', 'info');
        
        // In Phase 1, we'll simulate audio generation
        // In Phase 2, this will generate actual FSK audio
        setTimeout(() => {
            this.log('🔊 Audio signal generated (simulated)', 'info');
        }, 500);
    }

    stopPairing() {
        this.isPairing = false;
        
        this.elements.startPairingBtn.style.display = 'inline-block';
        this.elements.stopPairingBtn.style.display = 'none';
        
        this.elements.pairingStatus.innerHTML = `
            <p>Ready to start pairing...</p>
        `;
        this.elements.pairingStatus.classList.remove('active');
        
        this.log('🛑 Stopped pairing broadcast', 'info');
    }

    updateNetworkStatus(connectionInfo) {
        this.elements.localIP.textContent = connectionInfo.ip;
        this.elements.websocketURL.textContent = connectionInfo.url;
        this.elements.manualConnectionURL.textContent = connectionInfo.url;
    }

    updateConnectionStatus(status) {
        const statusDot = this.elements.serverStatus.querySelector('.status-dot');
        const statusText = this.elements.serverStatus.querySelector('.status-text');
        
        statusDot.className = `status-dot ${status}`;
        
        switch (status) {
            case 'online':
                statusText.textContent = 'Connected';
                break;
            case 'connecting':
                statusText.textContent = 'Connecting...';
                break;
            case 'offline':
                statusText.textContent = 'Disconnected';
                break;
        }
    }

    enableControls(enabled) {
        this.elements.showQRBtn.disabled = !enabled;
        this.elements.copyURLBtn.disabled = !enabled;
        this.elements.copyPhoneURLBtn.disabled = !enabled;
        this.elements.startPairingBtn.disabled = !enabled;
    }

    updateDeviceList(devices) {
        const phoneDevices = devices.filter(d => d.deviceType === 'phone');
        
        if (phoneDevices.length === 0) {
            this.elements.deviceList.innerHTML = '<p class="no-devices">No devices connected yet</p>';
            return;
        }
        
        this.elements.deviceList.innerHTML = phoneDevices.map(device => `
            <div class="device-item">
                <div class="device-info">
                    <span class="device-type">📱 Phone</span>
                    <span class="device-id">${device.connectionId.substr(0, 12)}...</span>
                </div>
                <span class="device-status connected">Connected</span>
            </div>
        `).join('');
    }

    showQRModal() {
        this.elements.qrModal.style.display = 'flex';
        this.generateQRCode();
    }

    hideQRModal() {
        this.elements.qrModal.style.display = 'none';
    }

    generateQRCode() {
        const connectionInfo = this.networkDiscovery.getConnectionInfo();
        const qrData = JSON.stringify({
            url: connectionInfo.url,
            type: 'ultrasonic-pairing',
            timestamp: Date.now()
        });
        
        // For Phase 1, show a placeholder
        // In production, this would generate an actual QR code
        this.elements.qrCodeContainer.innerHTML = `
            <div style="
                width: 200px; 
                height: 200px; 
                border: 2px solid #333; 
                display: flex; 
                align-items: center; 
                justify-content: center;
                font-size: 12px;
                text-align: center;
                line-height: 1.4;
                background: white;
            ">
                📱 QR Code Placeholder<br>
                <small>URL: ${connectionInfo.url}</small><br>
                <small>(Phase 1 - Manual entry for now)</small>
            </div>
        `;
    }

    async copyConnectionURL() {
        const connectionInfo = this.networkDiscovery.getConnectionInfo();
        
        try {
            await navigator.clipboard.writeText(connectionInfo.url);
            this.log('📋 Connection URL copied to clipboard', 'success');
        } catch (error) {
            this.log('❌ Failed to copy URL to clipboard', 'error');
        }
    }

    async copyPhoneAppURL() {
        // Prefer server-reported IP shown in the UI; fallback to discovery info
        const displayedIP = (this.elements.localIP.textContent || '').trim();
        const ip = displayedIP && displayedIP !== 'Detecting...' ? displayedIP : this.networkDiscovery.getConnectionInfo().ip;
        const phoneURL = `http://${ip}:3001`;
        
        try {
            await navigator.clipboard.writeText(phoneURL);
            this.log(`📋 Phone URL copied: ${phoneURL}`, 'success');
        } catch (error) {
            this.log('❌ Failed to copy Phone URL to clipboard', 'error');
        }
    }

    log(message, type = 'info') {
        const timestamp = new Date().toLocaleTimeString();
        const logEntry = document.createElement('div');
        logEntry.className = `log-entry ${type}`;
        logEntry.textContent = `[${timestamp}] ${message}`;
        
        this.elements.logEntries.appendChild(logEntry);
        this.elements.logEntries.scrollTop = this.elements.logEntries.scrollHeight;
        
        // Keep only last 50 entries
        while (this.elements.logEntries.children.length > 50) {
            this.elements.logEntries.removeChild(this.elements.logEntries.firstChild);
        }
    }
}

// Add CSS for spin animation
const style = document.createElement('style');
style.textContent = `
    @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }
`;
document.head.appendChild(style);

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const app = new ComputerApp();
    app.initialize().catch(console.error);
    
    // Make app globally accessible for debugging
    window.computerApp = app;
});

