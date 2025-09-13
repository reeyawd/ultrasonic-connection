// Phone App - Main Entry Point
// Coordinates connection setup, pairing, and control functionality

import { WebSocketClient } from './websocket-client.js';

class PhoneApp {
    constructor() {
        this.wsClient = new WebSocketClient();
        
        // App state
        this.currentScreen = 'setup';
        this.isConnected = false;
        this.isPaired = false;
        this.isListening = false;
        this.currentSession = null;
        this.pairedComputerId = null;
        this.computerURL = null;
        
        // UI elements
        this.elements = this.getUIElements();
        
        console.log('📱 Phone App initialized');
    }

    getUIElements() {
        return {
            // Screens
            setupScreen: document.getElementById('setupScreen'),
            manualScreen: document.getElementById('manualScreen'),
            connectingScreen: document.getElementById('connectingScreen'),
            pairingScreen: document.getElementById('pairingScreen'),
            controlScreen: document.getElementById('controlScreen'),
            
            // Setup screen
            manualConnectBtn: document.getElementById('manualConnectBtn'),
            qrConnectBtn: document.getElementById('qrConnectBtn'),
            autoDiscoverBtn: document.getElementById('autoDiscoverBtn'),
            
            // Manual connection
            backToSetupBtn: document.getElementById('backToSetupBtn'),
            ipInput: document.getElementById('ipInput'),
            portInput: document.getElementById('portInput'),
            connectBtn: document.getElementById('connectBtn'),
            
            // Connecting screen
            connectingMessage: document.getElementById('connectingMessage'),
            connectionDetails: document.getElementById('connectionDetails'),
            cancelConnectBtn: document.getElementById('cancelConnectBtn'),
            
            // Pairing screen
            pairingStatus: document.getElementById('pairingStatus'),
            startListeningBtn: document.getElementById('startListeningBtn'),
            stopListeningBtn: document.getElementById('stopListeningBtn'),
            
            // Control screen
            controlButtons: document.querySelectorAll('.control-btn'),
            sessionId: document.getElementById('sessionId'),
            latencyDisplay: document.getElementById('latencyDisplay'),
            disconnectBtn: document.getElementById('disconnectBtn'),
            
            // Status bar
            statusMessage: document.getElementById('statusMessage')
        };
    }

    async initialize() {
        try {
            console.log('🚀 Initializing phone app...');
            this.updateStatus('Initializing app...');
            
            // Setup WebSocket events
            this.setupWebSocketEvents();
            
            // Setup UI event handlers
            this.setupUIEvents();
            
            // Request microphone permission early for Phase 2
            await this.requestMicrophonePermission();
            
            this.updateStatus('Ready to connect');
            console.log('✅ Phone app ready');
            
        } catch (error) {
            console.error('❌ Initialization failed:', error);
            this.updateStatus(`Initialization failed: ${error.message}`);
        }
    }

    setupWebSocketEvents() {
        this.wsClient.addEventListener('connected', () => this.handleWebSocketConnected());
        this.wsClient.addEventListener('disconnected', () => this.handleWebSocketDisconnected());
        this.wsClient.addEventListener('pairing_available', (event) => this.handlePairingAvailable(event.detail));
        this.wsClient.addEventListener('pairing_success', (event) => this.handlePairingSuccess(event.detail));
        this.wsClient.addEventListener('command_response', (event) => this.handleCommandResponse(event.detail));
        this.wsClient.addEventListener('error', (event) => this.handleWebSocketError(event.detail || event));
    }

    setupUIEvents() {
        // Setup screen navigation
        this.elements.manualConnectBtn.addEventListener('click', () => {
            this.showScreen('manual');
        });
        
        this.elements.backToSetupBtn.addEventListener('click', () => {
            this.showScreen('setup');
        });
        
        // Manual connection
        this.elements.connectBtn.addEventListener('click', () => {
            this.connectToComputer();
        });
        
        this.elements.cancelConnectBtn.addEventListener('click', () => {
            this.cancelConnection();
        });
        
        // Pairing
        this.elements.startListeningBtn.addEventListener('click', () => {
            this.startListening();
        });
        
        this.elements.stopListeningBtn.addEventListener('click', () => {
            this.stopListening();
        });
        
        // Control buttons
        this.elements.controlButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const command = btn.dataset.command;
                const color = btn.dataset.color;
                this.sendCommand(command, { color });
            });
        });
        
        // Disconnect
        this.elements.disconnectBtn.addEventListener('click', () => {
            this.disconnect();
        });
        
        // Form submission
        this.elements.ipInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.connectToComputer();
            }
        });
        
        // Auto-fill common IPs on focus
        this.elements.ipInput.addEventListener('focus', () => {
            if (!this.elements.ipInput.value) {
                this.suggestCommonIPs();
            }
        });
    }

    async requestMicrophonePermission() {
        try {
            console.log('🎤 Requesting microphone permission...');
            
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
            console.log('✅ Microphone permission granted');
            
        } catch (error) {
            console.warn('⚠️ Microphone permission denied:', error);
            this.updateStatus('Microphone permission needed for pairing');
        }
    }

    suggestCommonIPs() {
        // Show common IP suggestions as placeholder
        const commonIPs = ['192.168.1.100', '192.168.0.100', '10.0.0.100'];
        const randomIP = commonIPs[Math.floor(Math.random() * commonIPs.length)];
        this.elements.ipInput.placeholder = `e.g., ${randomIP}`;
    }

    async connectToComputer() {
        const ip = this.elements.ipInput.value.trim();
        const port = this.elements.portInput.value || '8080';
        
        if (!ip) {
            this.updateStatus('Please enter an IP address');
            return;
        }
        
        if (!this.isValidIP(ip)) {
            this.updateStatus('Please enter a valid IP address');
            return;
        }
        
        this.computerURL = `ws://${ip}:${port}`;
        
        this.showScreen('connecting');
        this.elements.connectingMessage.textContent = 'Connecting to computer...';
        this.elements.connectionDetails.textContent = this.computerURL;
        this.updateStatus('Connecting...');
        
        try {
            await this.wsClient.connect(this.computerURL);
        } catch (error) {
            console.error('❌ Connection failed:', error);
            this.updateStatus(`Connection failed: ${error.message}`);
            this.showScreen('manual');
        }
    }

    cancelConnection() {
        this.wsClient.disconnect();
        this.showScreen('manual');
        this.updateStatus('Connection cancelled');
    }

    handleWebSocketConnected() {
        console.log('✅ Connected to computer');
        this.isConnected = true;
        this.updateStatus('Connected to computer');
        
        // Register as phone device
        this.wsClient.send({
            type: 'register',
            deviceType: 'phone',
            capabilities: {
                audio: { microphone: true, sampleRate: 44100 },
                control: { touch: true }
            }
        });
        
        // Move to pairing screen
        this.showScreen('pairing');
    }

    handleWebSocketDisconnected() {
        console.log('❌ Disconnected from computer');
        this.isConnected = false;
        this.isPaired = false;
        this.currentSession = null;
        this.updateStatus('Disconnected from computer');
        this.showScreen('setup');
    }

    handlePairingAvailable(data) {
        const { computerId, sessionId } = data;
        console.log(`🎵 Pairing available from computer: ${computerId}`);
        
        this.pairedComputerId = computerId;
        this.currentSession = sessionId;
        
        this.elements.pairingStatus.innerHTML = `
            <p>🎵 Pairing signal detected!</p>
            <p>Computer is broadcasting pairing signal</p>
            <p>Session: ${sessionId}</p>
        `;
        
        // In Phase 1, simulate audio detection
        // In Phase 2, this will start actual audio processing
        this.simulateAudioDetection(sessionId, computerId);
    }

    // Phase 1: Simulate audio detection for testing
    simulateAudioDetection(sessionId, computerId) {
        this.updateStatus('Simulating audio detection...');
        
        // Simulate detection after 2 seconds
        setTimeout(() => {
            console.log('🔊 Audio token detected (simulated)');
            
            // Send token detected message
            this.wsClient.send({
                type: 'token_detected',
                sessionId,
                computerId,
                detectionTime: 2000,
                audioQuality: 0.95
            });
        }, 2000);
    }

    handlePairingSuccess(data) {
        const { computerId, sessionId } = data;
        console.log(`✅ Pairing successful with computer: ${computerId}`);
        
        this.isPaired = true;
        this.currentSession = sessionId;
        this.pairedComputerId = computerId;
        
        this.elements.sessionId.textContent = sessionId;
        this.updateStatus('Paired successfully!');
        this.showScreen('control');
    }

    startListening() {
        if (this.isListening) return;
        
        this.isListening = true;
        this.elements.startListeningBtn.classList.add('hidden');
        this.elements.stopListeningBtn.classList.remove('hidden');
        
        this.elements.pairingStatus.innerHTML = `
            <p class="listening">🎤 Listening for pairing signal...</p>
            <p>Keep phone near computer speakers</p>
        `;
        this.elements.pairingStatus.classList.add('listening');
        
        this.updateStatus('Listening for audio signal...');
        console.log('🎤 Started listening for pairing signal');
        
        // In Phase 2, this will start actual audio processing
        // For Phase 1, we just show the listening state
    }

    stopListening() {
        if (!this.isListening) return;
        
        this.isListening = false;
        this.elements.startListeningBtn.classList.remove('hidden');
        this.elements.stopListeningBtn.classList.add('hidden');
        
        this.elements.pairingStatus.innerHTML = `
            <p>Waiting for pairing signal...</p>
        `;
        this.elements.pairingStatus.classList.remove('listening');
        
        this.updateStatus('Stopped listening');
        console.log('🛑 Stopped listening for pairing signal');
    }

    sendCommand(action, parameters = {}) {
        if (!this.isPaired || !this.currentSession) {
            this.updateStatus('Not paired with computer');
            return;
        }
        
        const startTime = performance.now();
        const command = {
            action,
            parameters,
            commandId: Date.now().toString()
        };
        
        console.log(`🎮 Sending command: ${action}`, parameters);
        
        this.wsClient.send({
            type: 'command',
            sessionId: this.currentSession,
            command
        });
        
        // Store command timing for latency calculation
        this.commandStartTime = startTime;
        this.updateStatus(`Command sent: ${action}`);
    }

    handleCommandResponse(data) {
        const { result } = data;
        
        if (this.commandStartTime) {
            const latency = performance.now() - this.commandStartTime;
            this.elements.latencyDisplay.textContent = latency.toFixed(0);
            this.commandStartTime = null;
        }
        
        if (result.status === 'success') {
            console.log('✅ Command executed successfully');
        } else {
            console.warn('⚠️ Command execution failed:', result.error);
            this.updateStatus(`Command failed: ${result.error}`);
        }
    }

    handleWebSocketError(error) {
        console.error('❌ WebSocket error:', error);
        this.updateStatus(`Connection error: ${error.message}`);
    }

    disconnect() {
        this.wsClient.disconnect();
        this.isConnected = false;
        this.isPaired = false;
        this.currentSession = null;
        this.pairedComputerId = null;
        this.showScreen('setup');
        this.updateStatus('Disconnected');
    }

    showScreen(screenName) {
        // Hide all screens
        Object.values(this.elements).forEach(element => {
            if (element && element.classList && element.classList.contains('screen')) {
                element.classList.add('hidden');
            }
        });
        
        // Show target screen
        const targetScreen = this.elements[`${screenName}Screen`];
        if (targetScreen) {
            targetScreen.classList.remove('hidden');
            this.currentScreen = screenName;
            console.log(`📱 Switched to ${screenName} screen`);
        }
    }

    updateStatus(message) {
        this.elements.statusMessage.textContent = message;
        console.log(`📊 Status: ${message}`);
    }

    isValidIP(ip) {
        const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
        if (!ipRegex.test(ip)) return false;
        
        return ip.split('.').every(octet => {
            const num = parseInt(octet, 10);
            return num >= 0 && num <= 255;
        });
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const app = new PhoneApp();
    app.initialize().catch(console.error);
    
    // Make app globally accessible for debugging
    window.phoneApp = app;
    
    // Prevent zoom on input focus (iOS)
    document.addEventListener('touchstart', () => {}, { passive: true });
});

