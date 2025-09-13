// WebSocket Client for Phone App
// Minimal EventTarget-based client matching phone app expectations

export class WebSocketClient extends EventTarget {
    constructor() {
        super();
        this.ws = null;
        this.connectionId = null;
        this.isConnected = false;
        this.heartbeatInterval = null;
    }

    async connect(url) {
        return new Promise((resolve, reject) => {
            try {
                this.ws = new WebSocket(url);

                const timeout = setTimeout(() => {
                    reject(new Error('Connection timeout'));
                }, 10000);

                this.ws.onopen = () => {
                    clearTimeout(timeout);
                    this.handleOpen();
                    resolve();
                };

                this.ws.onmessage = (event) => this.handleMessage(event);
                this.ws.onclose = (event) => this.handleClose(event);
                this.ws.onerror = (error) => {
                    clearTimeout(timeout);
                    this.handleError(error);
                };
            } catch (error) {
                reject(error);
            }
        });
    }

    handleOpen() {
        this.isConnected = true;
        this.startHeartbeat();
        this.dispatchEvent(new CustomEvent('connected'));
    }

    handleMessage(event) {
        try {
            const message = JSON.parse(event.data);
            switch (message.type) {
                case 'registered':
                    this.connectionId = message.connectionId;
                    this.dispatchEvent(new CustomEvent('registered', { detail: message }));
                    break;
                case 'pairing_available':
                    this.dispatchEvent(new CustomEvent('pairing_available', { detail: message }));
                    break;
                case 'pairing_success':
                    this.dispatchEvent(new CustomEvent('pairing_success', { detail: message }));
                    break;
                case 'command':
                    // Commands forwarded to phone (from computer)
                    this.dispatchEvent(new CustomEvent('command', { detail: message }));
                    break;
                case 'pong':
                    // Heartbeat acknowledgement
                    break;
                case 'error':
                    this.dispatchEvent(new CustomEvent('error', { detail: new Error(message.message || 'Server error') }));
                    break;
                default:
                    // Unknown messages are ignored
                    break;
            }
        } catch (error) {
            this.dispatchEvent(new CustomEvent('error', { detail: error }));
        }
    }

    handleClose(event) {
        this.isConnected = false;
        this.stopHeartbeat();
        this.dispatchEvent(new CustomEvent('disconnected', { detail: event }));
    }

    handleError(error) {
        this.dispatchEvent(new CustomEvent('error', { detail: error }));
    }

    send(message) {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
            return false;
        }
        try {
            const payload = JSON.stringify({
                ...message,
                timestamp: Date.now(),
                connectionId: this.connectionId
            });
            this.ws.send(payload);
            return true;
        } catch (error) {
            this.dispatchEvent(new CustomEvent('error', { detail: error }));
            return false;
        }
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

    startHeartbeat() {
        this.stopHeartbeat();
        this.heartbeatInterval = setInterval(() => {
            if (this.isConnected) {
                this.send({ type: 'ping' });
            }
        }, 30000);
    }

    stopHeartbeat() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    }
}


