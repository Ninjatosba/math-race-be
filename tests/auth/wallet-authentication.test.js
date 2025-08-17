#!/usr/bin/env node

/**
 * Authentication Test Suite - Wallet Authentication
 * 
 * Tests wallet signature verification, session management, and security
 */

const { ethers } = require('ethers');

const API_BASE = 'http://localhost:3000/api';

// Test wallets with known private keys
const WALLET_1 = {
    privateKey: '0x0123456789012345678901234567890123456789012345678901234567890123',
    wallet: new ethers.Wallet('0x0123456789012345678901234567890123456789012345678901234567890123'),
};

const WALLET_2 = {
    privateKey: '0x1123456789012345678901234567890123456789012345678901234567890124',
    wallet: new ethers.Wallet('0x1123456789012345678901234567890123456789012345678901234567890124'),
};

WALLET_1.address = WALLET_1.wallet.address;
WALLET_2.address = WALLET_2.wallet.address;

console.log('🔐 Wallet Authentication Test Suite');
console.log('==================================');
console.log(`Wallet 1: ${WALLET_1.address}`);
console.log(`Wallet 2: ${WALLET_2.address}`);
console.log('');

// Colors for output
const colors = {
    red: '\x1b[31m',
    green: '\x1b[32m',
    blue: '\x1b[34m',
    yellow: '\x1b[33m',
    reset: '\x1b[0m'
};

function log(message, color = 'reset')
{
    console.log(`${colors[color]}${message}${colors.reset}`);
}

function logTest(testNum, description)
{
    log(`\n🧪 Test ${testNum}: ${description}`, 'blue');
}

function logSuccess(message)
{
    log(`✅ ${message}`, 'green');
}

function logError(message)
{
    log(`❌ ${message}`, 'red');
}

// Utility function to make HTTP requests
async function apiRequest(endpoint, options = {})
{
    const url = `${API_BASE}${endpoint}`;
    const defaultHeaders = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    try {
        const response = await fetch(url, {
            ...options,
            headers: defaultHeaders
        });

        let data;
        try {
            data = await response.json();
        } catch (e) {
            data = { error: 'Invalid JSON response' };
        }

        console.log(`${options.method || 'GET'} ${endpoint} -> Status: ${response.status}`);
        console.log('Response:', JSON.stringify(data, null, 2));
        console.log('---');

        return { response, data, status: response.status };
    } catch (error) {
        logError(`Request failed: ${error.message}`);
        return { error: error.message, status: 0 };
    }
}

// Generate signature for a wallet
async function generateSignature(wallet, nonce)
{
    return await wallet.signMessage(nonce);
}

// Test cases
const authTests = [
    {
        name: 'Valid Wallet 1 Authentication',
        test: async () =>
        {
            const nonce = `auth-test-${Date.now()}-1`;
            const signature = await generateSignature(WALLET_1.wallet, nonce);

            const result = await apiRequest('/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    address: WALLET_1.address,
                    signature: signature,
                    nonce: nonce
                })
            });

            if (result.status === 200 && result.data.success && result.data.token) {
                logSuccess('Wallet 1 authenticated successfully');
                return { success: true, token: result.data.token };
            } else {
                logError('Wallet 1 authentication failed');
                return { success: false };
            }
        }
    },
    {
        name: 'Valid Wallet 2 Authentication',
        test: async () =>
        {
            const nonce = `auth-test-${Date.now()}-2`;
            const signature = await generateSignature(WALLET_2.wallet, nonce);

            const result = await apiRequest('/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    address: WALLET_2.address,
                    signature: signature,
                    nonce: nonce
                })
            });

            if (result.status === 200 && result.data.success && result.data.token) {
                logSuccess('Wallet 2 authenticated successfully');
                return { success: true, token: result.data.token };
            } else {
                logError('Wallet 2 authentication failed');
                return { success: false };
            }
        }
    },
    {
        name: 'Address Mismatch Attack Prevention',
        test: async () =>
        {
            const nonce = `auth-test-${Date.now()}-3`;
            const signature = await generateSignature(WALLET_1.wallet, nonce);

            const result = await apiRequest('/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    address: WALLET_2.address, // Wrong address
                    signature: signature,
                    nonce: nonce
                })
            });

            if (result.status === 401 && !result.data.success) {
                logSuccess('Address mismatch correctly detected and blocked');
                return { success: true };
            } else {
                logError('Address mismatch attack succeeded - SECURITY VULNERABILITY!');
                return { success: false };
            }
        }
    },
    {
        name: 'Empty Signature Rejection',
        test: async () =>
        {
            const nonce = `auth-test-${Date.now()}-4`;

            const result = await apiRequest('/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    address: WALLET_1.address,
                    signature: '',
                    nonce: nonce
                })
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Empty signature correctly rejected');
                return { success: true };
            } else {
                logError('Empty signature was accepted - SECURITY VULNERABILITY!');
                return { success: false };
            }
        }
    },
    {
        name: 'Missing Fields Validation',
        test: async () =>
        {
            const result = await apiRequest('/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    address: WALLET_1.address
                    // Missing signature and nonce
                })
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Missing fields correctly rejected');
                return { success: true };
            } else {
                logError('Missing fields were accepted - SECURITY VULNERABILITY!');
                return { success: false };
            }
        }
    }
];

// Run auth tests
async function runAuthTests()
{
    let passedTests = 0;
    let totalTests = authTests.length;
    let validToken = null;

    for (let i = 0; i < authTests.length; i++) {
        const test = authTests[i];
        logTest(i + 1, test.name);

        try {
            const result = await test.test();
            if (result.success) {
                passedTests++;
                if (result.token && !validToken) {
                    validToken = result.token;
                }
            }
        } catch (error) {
            logError(`Test ${i + 1} threw an exception: ${error.message}`);
        }
    }

    // Test session validation if we have a token
    if (validToken) {
        logTest(authTests.length + 1, 'Session Token Validation');
        const sessionResult = await apiRequest('/auth/session', {
            headers: { 'Authorization': `Bearer ${validToken}` }
        });

        if (sessionResult.status === 200 && sessionResult.data.success) {
            logSuccess('Session token validation successful');
            passedTests++;
        } else {
            logError('Session token validation failed');
        }
        totalTests++;
    }

    console.log('\n' + '='.repeat(50));
    log(`📊 Auth Test Results: ${passedTests}/${totalTests} tests passed`,
        passedTests === totalTests ? 'green' : 'red');

    return passedTests === totalTests;
}

// Check if fetch is available
if (typeof fetch === 'undefined') {
    logError('This test requires Node.js 18+ or you need to install node-fetch');
    process.exit(1);
}

// Export for use in integration tests
module.exports = {
    runAuthTests,
    WALLET_1,
    WALLET_2,
    generateSignature,
    apiRequest
};

// Run tests if called directly
if (require.main === module) {
    runAuthTests();
}
