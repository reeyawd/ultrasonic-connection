#!/usr/bin/env node

// Phase 1 Integration Test Script
// Quick verification of utilities and basic functionality

import { calculateCRC8, verifyCRC8, getCRC8TestCases } from './shared/crc8.js';
import { formatToken, parseToken, validateTokenFormat, generateSessionId, BIT_UTILS_TEST } from './shared/bit-utils.js';
import { AUDIO_CONFIG, TOKEN_CONFIG, getOptimalProfile, calculateTransmissionTime } from './shared/audio-config.js';

console.log('🧪 Phase 1 Integration Tests\n');

let testsPassed = 0;
let testsTotal = 0;

function test(name, testFn) {
    testsTotal++;
    try {
        const result = testFn();
        if (result) {
            console.log(`✅ ${name}`);
            testsPassed++;
        } else {
            console.log(`❌ ${name} - Test failed`);
        }
    } catch (error) {
        console.log(`❌ ${name} - Error: ${error.message}`);
    }
}

// Test CRC8 functionality
console.log('🔢 Testing CRC8 Utilities:');
test('CRC8 calculation works', () => {
    const testData = 0x12345;
    const crc = calculateCRC8(testData);
    return typeof crc === 'number' && crc >= 0 && crc <= 255;
});

test('CRC8 verification works', () => {
    const testData = 0x12345;
    const crc = calculateCRC8(testData);
    return verifyCRC8(testData, crc);
});

test('CRC8 test cases pass', () => {
    const testCases = getCRC8TestCases();
    return testCases.every(testCase => {
        const calculated = calculateCRC8(testCase.data);
        return calculated === testCase.expected;
    });
});

// Test bit manipulation utilities
console.log('\n🔧 Testing Bit Utilities:');
test('Bit operations work correctly', () => {
    return BIT_UTILS_TEST.testBitOperations();
});

test('Token formatting works', () => {
    const sessionId = 0x12345;
    const crc = calculateCRC8(sessionId);
    const token = formatToken(sessionId, crc);
    return typeof token === 'number' && token > 0;
});

test('Token parsing works', () => {
    const sessionId = 0x12345;
    const crc = calculateCRC8(sessionId);
    const token = formatToken(sessionId, crc);
    const parsed = parseToken(token);
    
    console.log(`Debug: sessionId=${sessionId.toString(16)}, crc=${crc.toString(16)}`);
    console.log(`Debug: token=${token.toString(16)}`);
    console.log(`Debug: parsed.sessionId=${parsed.sessionId.toString(16)}, parsed.crc=${parsed.crc.toString(16)}`);
    console.log(`Debug: parsed.startMarker=${parsed.startMarker.toString(2)}, parsed.endMarker=${parsed.endMarker.toString(2)}`);
    
    return parsed.sessionId === sessionId && 
           parsed.crc === crc &&
           parsed.startMarker === 0b1010 &&
           parsed.endMarker === 0b0101;
});

test('Token validation works', () => {
    const sessionId = 0x12345;
    const crc = calculateCRC8(sessionId);
    const token = formatToken(sessionId, crc);
    const validation = validateTokenFormat(token);
    
    return validation.valid && validation.errors.length === 0;
});

test('Session ID generation works', () => {
    const sessionId = generateSessionId();
    return typeof sessionId === 'number' && 
           sessionId >= 0 && 
           sessionId < 0x100000; // 20-bit max
});

// Test audio configuration
console.log('\n🎵 Testing Audio Configuration:');
test('Audio config has required fields', () => {
    return AUDIO_CONFIG.FREQ_0 && 
           AUDIO_CONFIG.FREQ_1 && 
           AUDIO_CONFIG.BIT_DURATION && 
           AUDIO_CONFIG.SAMPLE_RATE;
});

test('Token config is valid', () => {
    return TOKEN_CONFIG.TOTAL_BITS === 36 &&
           TOKEN_CONFIG.SESSION_ID_BITS === 20 &&
           TOKEN_CONFIG.CRC_BITS === 8;
});

test('Speaker profiles work', () => {
    const profile = getOptimalProfile('balanced');
    return profile && profile.FREQ_0 && profile.FREQ_1;
});

test('Transmission time calculation works', () => {
    const time = calculateTransmissionTime();
    return typeof time === 'number' && time === TOKEN_CONFIG.TOTAL_BITS * AUDIO_CONFIG.BIT_DURATION;
});

// Test integration scenarios
console.log('\n🔄 Testing Integration Scenarios:');
test('End-to-end token flow works', () => {
    // Simulate complete token generation, transmission, and validation
    const sessionId = generateSessionId();
    const crc = calculateCRC8(sessionId);
    const token = formatToken(sessionId, crc);
    const parsed = parseToken(token);
    const validation = validateTokenFormat(token);
    const verified = verifyCRC8(parsed.sessionId, parsed.crc);
    
    return validation.valid && verified && parsed.sessionId === sessionId;
});

test('Performance targets are reasonable', () => {
    const transmissionTime = calculateTransmissionTime();
    const maxPairingTime = 8000; // 8 seconds
    const targetLatency = 200; // 200ms
    
    return transmissionTime < maxPairingTime && targetLatency < 1000;
});

test('Frequency separation is adequate', () => {
    const separation = AUDIO_CONFIG.FREQ_1 - AUDIO_CONFIG.FREQ_0;
    const tolerance = AUDIO_CONFIG.FREQUENCY_TOLERANCE;
    
    return separation >= tolerance * 2; // At least 2x tolerance for reliable detection
});

// Summary
console.log('\n📊 Test Results:');
console.log(`✅ Tests passed: ${testsPassed}/${testsTotal}`);
console.log(`📈 Success rate: ${((testsPassed / testsTotal) * 100).toFixed(1)}%`);

if (testsPassed === testsTotal) {
    console.log('\n🎉 All tests passed! Phase 1 utilities are working correctly.');
    console.log('\n📋 Next steps:');
    console.log('1. Start WebSocket server: npm start');
    console.log('2. Open computer app: http://localhost:3000');
    console.log('3. Open phone app: http://YOUR_IP:3001');
    console.log('4. Follow PHASE1_TESTING.md for full integration test');
} else {
    console.log('\n❌ Some tests failed. Please check the utilities before proceeding.');
    process.exit(1);
}

// Additional debugging info
console.log('\n🔍 Configuration Summary:');
console.log(`Audio frequencies: ${AUDIO_CONFIG.FREQ_0}Hz / ${AUDIO_CONFIG.FREQ_1}Hz`);
console.log(`Bit duration: ${AUDIO_CONFIG.BIT_DURATION}ms`);
console.log(`Token length: ${TOKEN_CONFIG.TOTAL_BITS} bits`);
console.log(`Transmission time: ${calculateTransmissionTime()}ms`);
console.log(`Sample rate: ${AUDIO_CONFIG.SAMPLE_RATE}Hz`);

// Example token generation
const exampleSessionId = generateSessionId();
const exampleCRC = calculateCRC8(exampleSessionId);
const exampleToken = formatToken(exampleSessionId, exampleCRC);

console.log('\n🎯 Example Token:');
console.log(`Session ID: ${exampleSessionId} (0x${exampleSessionId.toString(16)})`);
console.log(`CRC: ${exampleCRC} (0x${exampleCRC.toString(16)})`);
console.log(`Token: 0x${exampleToken.toString(16).padStart(9, '0')}`);
console.log(`Binary: ${exampleToken.toString(2).padStart(36, '0')}`);
