// Bit Manipulation Utilities
// Helper functions for token formatting and bit operations

/**
 * Convert an integer to an array of bits (MSB first)
 * 
 * @param {number} value - The integer value to convert
 * @param {number} bitCount - Number of bits to extract
 * @returns {Array<number>} - Array of bits (0 or 1)
 */
export function integerToBits(value, bitCount) {
    const bits = [];
    for (let i = bitCount - 1; i >= 0; i--) {
        bits.push((value >> i) & 1);
    }
    return bits;
}

/**
 * Convert an array of bits to an integer
 * 
 * @param {Array<number>} bits - Array of bits (0 or 1)
 * @returns {number} - Resulting integer value
 */
export function bitsToInteger(bits) {
    let result = 0;
    for (let i = 0; i < bits.length; i++) {
        result = (result << 1) | (bits[i] & 1);
    }
    return result;
}

/**
 * Extract a range of bits from an integer
 * 
 * @param {number} value - Source integer
 * @param {number} startBit - Starting bit position (0-based, from right)
 * @param {number} bitCount - Number of bits to extract
 * @returns {number} - Extracted bits as integer
 */
export function extractBits(value, startBit, bitCount) {
    const mask = (1 << bitCount) - 1;
    return (value >> startBit) & mask;
}

/**
 * Set a range of bits in an integer
 * 
 * @param {number} target - Target integer to modify
 * @param {number} value - Value to insert
 * @param {number} startBit - Starting bit position (0-based, from right)
 * @param {number} bitCount - Number of bits to set
 * @returns {number} - Modified integer
 */
export function setBits(target, value, startBit, bitCount) {
    const mask = ((1 << bitCount) - 1) << startBit;
    return (target & ~mask) | ((value << startBit) & mask);
}

/**
 * Format a token according to the ultrasonic protocol
 * Token format: [START:4][SESSION_ID:20][CRC:8][END:4] = 36 bits
 * 
 * @param {number} sessionId - 20-bit session identifier
 * @param {number} crc - 8-bit CRC checksum
 * @param {number} startMarker - 4-bit start marker (default: 0b1010)
 * @param {number} endMarker - 4-bit end marker (default: 0b0101)
 * @returns {number} - Formatted 36-bit token
 */
export function formatToken(sessionId, crc, startMarker = 0b1010, endMarker = 0b0101) {
    // Ensure inputs are within valid ranges
    sessionId &= 0xFFFFF;  // 20 bits max
    crc &= 0xFF;           // 8 bits max
    startMarker &= 0xF;    // 4 bits max
    endMarker &= 0xF;      // 4 bits max
    
    // Assemble 36-bit token: [START:4][SESSION_ID:20][CRC:8][END:4]
    // Build from left to right for clarity
    let token = 0;
    
    // Add start marker (bits 35-32)
    token = startMarker;
    
    // Add session ID (bits 31-12)
    token = (token * Math.pow(2, 20)) + sessionId;
    
    // Add CRC (bits 11-4)  
    token = (token * Math.pow(2, 8)) + crc;
    
    // Add end marker (bits 3-0)
    token = (token * Math.pow(2, 4)) + endMarker;
    
    return token;
}

/**
 * Parse a token according to the ultrasonic protocol
 * 
 * @param {number} token - 36-bit token to parse
 * @returns {Object} - Parsed token components
 */
export function parseToken(token) {
    // Parse 36-bit token: [START:4][SESSION_ID:20][CRC:8][END:4]
    let remaining = token;
    
    // Extract end marker (bits 3-0)
    const endMarker = remaining & 0xF;
    remaining = Math.floor(remaining / 16);
    
    // Extract CRC (bits 11-4)
    const crc = remaining & 0xFF;
    remaining = Math.floor(remaining / 256);
    
    // Extract session ID (bits 31-12)
    const sessionId = remaining & 0xFFFFF;
    remaining = Math.floor(remaining / Math.pow(2, 20));
    
    // Extract start marker (bits 35-32)
    const startMarker = remaining & 0xF;
    
    return {
        startMarker,
        sessionId,
        crc,
        endMarker
    };
}

/**
 * Validate token format
 * 
 * @param {number} token - Token to validate
 * @param {number} expectedStart - Expected start marker (default: 0b1010)
 * @param {number} expectedEnd - Expected end marker (default: 0b0101)
 * @returns {Object} - Validation result with details
 */
export function validateTokenFormat(token, expectedStart = 0b1010, expectedEnd = 0b0101) {
    const parsed = parseToken(token);
    
    const validation = {
        valid: true,
        errors: [],
        parsed
    };
    
    if (parsed.startMarker !== expectedStart) {
        validation.valid = false;
        validation.errors.push(`Invalid start marker: expected ${expectedStart.toString(2)}, got ${parsed.startMarker.toString(2)}`);
    }
    
    if (parsed.endMarker !== expectedEnd) {
        validation.valid = false;
        validation.errors.push(`Invalid end marker: expected ${expectedEnd.toString(2)}, got ${parsed.endMarker.toString(2)}`);
    }
    
    return validation;
}

/**
 * Convert bits to binary string representation
 * 
 * @param {Array<number>} bits - Array of bits
 * @param {string} separator - Separator between bits (default: '')
 * @returns {string} - Binary string representation
 */
export function bitsToString(bits, separator = '') {
    return bits.map(bit => bit.toString()).join(separator);
}

/**
 * Convert binary string to bits array
 * 
 * @param {string} binaryString - Binary string (e.g., "101010")
 * @returns {Array<number>} - Array of bits
 */
export function stringToBits(binaryString) {
    return binaryString.split('').map(char => parseInt(char, 10)).filter(bit => bit === 0 || bit === 1);
}

/**
 * Calculate Hamming distance between two bit patterns
 * Useful for error detection and correction
 * 
 * @param {Array<number>} bits1 - First bit pattern
 * @param {Array<number>} bits2 - Second bit pattern
 * @returns {number} - Hamming distance (number of differing bits)
 */
export function hammingDistance(bits1, bits2) {
    const maxLength = Math.max(bits1.length, bits2.length);
    let distance = 0;
    
    for (let i = 0; i < maxLength; i++) {
        const bit1 = i < bits1.length ? bits1[i] : 0;
        const bit2 = i < bits2.length ? bits2[i] : 0;
        if (bit1 !== bit2) {
            distance++;
        }
    }
    
    return distance;
}

/**
 * Generate a random session ID within valid range
 * 
 * @returns {number} - Random 20-bit session ID
 */
export function generateSessionId() {
    // Generate random 20-bit number
    return Math.floor(Math.random() * 0x100000); // 2^20 = 1,048,576
}

/**
 * Debug helper: Format token with field labels
 * 
 * @param {number} token - Token to format
 * @returns {string} - Formatted debug string
 */
export function debugToken(token) {
    const parsed = parseToken(token);
    const bits = integerToBits(token, 36);
    
    return `
Token: 0x${token.toString(16).padStart(9, '0')}
Bits:  ${bitsToString(bits.slice(0, 4), '')} ${bitsToString(bits.slice(4, 24), '')} ${bitsToString(bits.slice(24, 32), '')} ${bitsToString(bits.slice(32, 36), '')}
       START(${parsed.startMarker.toString(2).padStart(4, '0')}) SESSION(${parsed.sessionId.toString(16).padStart(5, '0')}) CRC(${parsed.crc.toString(16).padStart(2, '0')}) END(${parsed.endMarker.toString(2).padStart(4, '0')})
    `.trim();
}

// Export test utilities
export const BIT_UTILS_TEST = {
    // Test token for validation
    generateTestToken() {
        const sessionId = 0x12345;
        const crc = 0xAB;
        return formatToken(sessionId, crc);
    },
    
    // Validate bit operations
    testBitOperations() {
        const testValue = 0b101010;
        const bits = integerToBits(testValue, 6);
        const reconstructed = bitsToInteger(bits);
        return reconstructed === testValue;
    }
};
