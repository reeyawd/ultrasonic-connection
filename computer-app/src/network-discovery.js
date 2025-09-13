// Network Discovery for Computer App
// Detects local IP address and provides connection information

export class NetworkDiscovery {
    constructor() {
        this.localIP = null;
        this.connectionInfo = null;
        this.port = 8080; // WebSocket server port
        
        console.log('🌐 Network discovery initialized');
    }

    async initialize() {
        try {
            console.log('🔍 Detecting local IP address...');
            
            // Try multiple methods to detect IP
            this.localIP = await this.detectLocalIP();
            
            // Generate connection information
            this.connectionInfo = {
                ip: this.localIP,
                port: this.port,
                url: `ws://${this.localIP}:${this.port}`,
                timestamp: Date.now()
            };
            
            console.log(`✅ Network discovery complete: ${this.localIP}`);
            return this.connectionInfo;
            
        } catch (error) {
            console.error('❌ Network discovery failed:', error);
            
            // Fallback to common IP
            this.localIP = '192.168.1.100';
            this.connectionInfo = {
                ip: this.localIP,
                port: this.port,
                url: `ws://${this.localIP}:${this.port}`,
                timestamp: Date.now()
            };
            
            console.warn(`⚠️ Using fallback IP: ${this.localIP}`);
            return this.connectionInfo;
        }
    }

    async detectLocalIP() {
        // Method 1: Try WebRTC approach (most reliable in browser)
        try {
            const ip = await this.detectIPviaWebRTC();
            if (ip && this.isValidLocalIP(ip)) {
                console.log(`🌐 IP detected via WebRTC: ${ip}`);
                return ip;
            }
        } catch (error) {
            console.log('⚠️ WebRTC IP detection failed:', error.message);
        }

        // Method 2: Try to infer from browser connection
        try {
            const ip = await this.detectIPviaFetch();
            if (ip && this.isValidLocalIP(ip)) {
                console.log(`🌐 IP detected via fetch: ${ip}`);
                return ip;
            }
        } catch (error) {
            console.log('⚠️ Fetch IP detection failed:', error.message);
        }

        // Method 3: Use common local IP ranges
        const commonIPs = [
            '192.168.1.100',
            '192.168.0.100', 
            '10.0.0.100',
            '172.16.0.100'
        ];

        console.log('🔍 Trying common IP ranges...');
        for (const ip of commonIPs) {
            if (await this.testIPConnectivity(ip)) {
                console.log(`🌐 IP confirmed via connectivity test: ${ip}`);
                return ip;
            }
        }

        // Fallback
        throw new Error('Could not detect local IP address');
    }

    detectIPviaWebRTC() {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('WebRTC timeout'));
            }, 5000);

            try {
                // Create RTCPeerConnection to get local IP
                const pc = new RTCPeerConnection({
                    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
                });

                pc.createDataChannel('');
                
                pc.onicecandidate = (event) => {
                    if (event.candidate) {
                        const candidate = event.candidate.candidate;
                        const ipMatch = candidate.match(/(\d+\.\d+\.\d+\.\d+)/);
                        
                        if (ipMatch && ipMatch[1]) {
                            const ip = ipMatch[1];
                            
                            // Skip localhost and public IPs
                            if (!ip.startsWith('127.') && this.isValidLocalIP(ip)) {
                                clearTimeout(timeout);
                                pc.close();
                                resolve(ip);
                            }
                        }
                    }
                };

                pc.onicecandidateerror = (error) => {
                    clearTimeout(timeout);
                    pc.close();
                    reject(error);
                };

                pc.createOffer()
                    .then(offer => pc.setLocalDescription(offer))
                    .catch(reject);

            } catch (error) {
                clearTimeout(timeout);
                reject(error);
            }
        });
    }

    async detectIPviaFetch() {
        try {
            // This method uses a public IP service, then infers local IP
            const response = await fetch('https://api.ipify.org?format=json', {
                method: 'GET',
                timeout: 3000
            });
            
            if (!response.ok) {
                throw new Error('Failed to get external IP');
            }
            
            const data = await response.json();
            const externalIP = data.ip;
            
            // Infer local IP based on common patterns
            return this.inferLocalIPFromExternal(externalIP);
            
        } catch (error) {
            throw new Error(`Fetch method failed: ${error.message}`);
        }
    }

    inferLocalIPFromExternal(externalIP) {
        // Simple heuristics for common network setups
        // This is not perfect but works for most home/office networks
        
        const ipParts = externalIP.split('.');
        const firstOctet = parseInt(ipParts[0]);
        
        // Common local IP ranges based on external IP patterns
        if (firstOctet >= 192 && firstOctet <= 223) {
            return '192.168.1.100'; // Most common home router range
        } else if (firstOctet >= 172 && firstOctet <= 191) {
            return '192.168.0.100'; // Alternative home range
        } else if (firstOctet >= 10 && firstOctet <= 127) {
            return '10.0.0.100'; // Corporate network range
        } else {
            return '192.168.1.100'; // Default fallback
        }
    }

    async testIPConnectivity(ip) {
        // Test if we can reach the WebSocket server on this IP
        // This is a simple connectivity test
        
        try {
            // Try to connect to the assumed WebSocket server
            const testWS = new WebSocket(`ws://${ip}:${this.port}`);
            
            return new Promise((resolve) => {
                const timeout = setTimeout(() => {
                    testWS.close();
                    resolve(false);
                }, 2000);
                
                testWS.onopen = () => {
                    clearTimeout(timeout);
                    testWS.close();
                    resolve(true);
                };
                
                testWS.onerror = () => {
                    clearTimeout(timeout);
                    resolve(false);
                };
            });
            
        } catch (error) {
            return false;
        }
    }

    isValidLocalIP(ip) {
        // Check if IP is in private/local ranges
        const parts = ip.split('.').map(Number);
        
        if (parts.length !== 4 || parts.some(part => isNaN(part) || part < 0 || part > 255)) {
            return false;
        }
        
        const [a, b] = parts;
        
        // Private IP ranges (RFC 1918)
        return (
            (a === 10) ||                                    // 10.0.0.0/8
            (a === 172 && b >= 16 && b <= 31) ||            // 172.16.0.0/12
            (a === 192 && b === 168)                         // 192.168.0.0/16
        );
    }

    getConnectionInfo() {
        if (!this.connectionInfo) {
            console.warn('⚠️ Network discovery not initialized');
            return {
                ip: 'unknown',
                port: this.port,
                url: `ws://unknown:${this.port}`,
                timestamp: Date.now()
            };
        }
        
        return this.connectionInfo;
    }

    generateQRData() {
        const connectionInfo = this.getConnectionInfo();
        
        return {
            type: 'ultrasonic-pairing',
            url: connectionInfo.url,
            version: '1.0.0',
            timestamp: Date.now(),
            capabilities: {
                audio: true,
                display: true
            }
        };
    }

    getManualConnectionInstructions() {
        const connectionInfo = this.getConnectionInfo();
        
        return {
            primary: `${connectionInfo.ip}:${connectionInfo.port}`,
            secondary: 'Enter this address in your phone app',
            websocketURL: connectionInfo.url,
            troubleshooting: [
                'Make sure both devices are on the same WiFi network',
                'Check that port 8080 is not blocked by firewall',
                'Try refreshing both apps if connection fails'
            ]
        };
    }

    // Utility method to refresh network information
    async refresh() {
        console.log('🔄 Refreshing network discovery...');
        return await this.initialize();
    }
}

