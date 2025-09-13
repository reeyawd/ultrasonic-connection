// WebSocket Client for Computer App
// Handles all WebSocket communication with the server

export class WebSocketClient extends EventTarget {
    constructor() {
        super();
        this.ws = null;
        this.connectionId = null;
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 1000;
        this.heartbeatInterval = null;
        
        console.log('🔌 WebSocket client initialized');
    }

    async connect(url) {
        try {
            console.log(`🔌 Connecting to WebSocket: ${url}`);
            
            this.ws = new WebSocket(url);
            
            this.ws.onopen = () => this.handleOpen();
            this.ws.onmessage = (event) => this.handleMessage(event);
            this.ws.onclose = (event) => this.handleClose(event);
            this.ws.onerror = (error) => this.handleError(error);
            
            // Wait for connection to be established
            return new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('Connection timeout'));
                }, 10000);
                
                this.ws.onopen = () => {
                    clearTimeout(timeout);
                    this.handleOpen();
                    resolve();
                };
                
                this.ws.onerror = (error) => {
                    clearTimeout(timeout);
                    reject(error);
                };
            });
            
        } catch (error) {
            console.error('WebSocket connection failed:', error);
            this.dispatchEvent(new CustomEvent('error', { detail: error }));
            throw error;
        }
    }

    handleOpen() {
        console.log('✅ WebSocket connected');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        
        // Start heartbeat
        this.startHeartbeat();
        
        this.dispatchEvent(new CustomEvent('connected'));
    }

    handleMessage(event) {
        try {
            const message = JSON.parse(event.data);
            console.log('📨 Received message:', message.type, message);
            
            switch (message.type) {
                case 'registered':
                    this.handleRegistered(message);
                    break;
                    
                case 'device_paired':
                    this.dispatchEvent(new CustomEvent('device_paired', { detail: message }));
                    break;
                    
                case 'command':
                    this.dispatchEvent(new CustomEvent('command', { detail: message }));
                    break;
                    
                case 'device_list_updated':
                    this.dispatchEvent(new CustomEvent('device_list_updated', { detail: message }));
                    break;
                    
                case 'pairing_available':
                    console.log('📢 Pairing available notification');
                    break;
                    
                case 'pong':
                    // Heartbeat response - connection is alive
                    break;
                    
                case 'error':
                    this.handleServerError(message);
                    break;
                    
                default:
                    console.warn('❓ Unknown message type:', message.type);
            }
            
        } catch (error) {
            console.error('❌ Message parsing error:', error);
        }
    }

    handleClose(event) {
        console.log(`🔌 WebSocket closed: ${event.code} - ${event.reason}`);
        this.isConnected = false;
        this.connectionId = null;
        
        this.stopHeartbeat();
        this.dispatchEvent(new CustomEvent('disconnected', { detail: event }));
        
        // Attempt reconnection if not a normal closure
        if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.attemptReconnection();
        }
    }

    handleError(error) {
        console.error('❌ WebSocket error:', error);
        this.dispatchEvent(new CustomEvent('error', { detail: error }));
    }

    handleRegistered(message) {
        const { connectionId, serverInfo } = message;
        this.connectionId = connectionId;
        
        console.log(`📝 Registered with server: ${connectionId}`);
        console.log('🖥️ Server info:', serverInfo);
        
        this.dispatchEvent(new CustomEvent('registered', { detail: message }));
    }

    handleServerError(message) {
        const { errorCode, message: errorMessage } = message;
        console.error(`🚨 Server error [${errorCode}]: ${errorMessage}`);
        
        this.dispatchEvent(new CustomEvent('error', { 
            detail: new Error(`${errorCode}: ${errorMessage}`) 
        }));
    }

    send(message) {
        if (!this.isConnected || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
            console.warn('⚠️ Cannot send message - WebSocket not connected');
            return false;
        }
        
        try {
            const messageStr = JSON.stringify({
                ...message,
                timestamp: Date.now(),
                connectionId: this.connectionId
            });
            
            this.ws.send(messageStr);
            console.log('📤 Sent message:', message.type, message);
            return true;
            
        } catch (error) {
            console.error('❌ Failed to send message:', error);
            return false;
        }
    }

    startHeartbeat() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
        }
        
        this.heartbeatInterval = setInterval(() => {
            if (this.isConnected) {
                this.send({ type: 'ping' });
            }
        }, 30000); // Every 30 seconds
    }

    stopHeartbeat() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    }

    attemptReconnection() {
        const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts);
        this.reconnectAttempts++;
        
        console.log(`🔄 Attempting reconnection in ${delay}ms (attempt ${this.reconnectAttempts})`);
        
        setTimeout(() => {
            if (!this.isConnected) {
                // Try to reconnect to the same URL
                const lastUrl = this.ws?.url;
                if (lastUrl) {
                    this.connect(lastUrl).catch(error => {
                        console.error('🔄 Reconnection failed:', error);
                    });
                }
            }
        }, delay);
    }

    disconnect() {
        if (this.ws) {
            this.stopHeartbeat();
            this.ws.close(1000, 'User disconnected');
            this.ws = null;
            this.isConnected = false;
            this.connectionId = null;
        }
    }

    // Helper methods for common operations
    startPairing(sessionId) {
        return this.send({
            type: 'start_pairing',
            sessionId
        });
    }

    sendCommand(command, sessionId) {
        return this.send({
            type: 'command',
            sessionId,
            command
        });
    }

    getConnectionStatus() {
        return {
            isConnected: this.isConnected,
            connectionId: this.connectionId,
            readyState: this.ws?.readyState,
            url: this.ws?.url
        };
    }
}

