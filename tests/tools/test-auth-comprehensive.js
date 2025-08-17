#!/usr/bin/env node

/**
 * Comprehensive Authentication Test Suite
 * Tests all auth edge cases, security scenarios, and session management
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

console.log('🔐 Comprehensive Authentication Test Suite');
console.log('==========================================');
console.log(`Wallet 1 Address: ${WALLET_1.address}`);
console.log(`Wallet 2 Address: ${WALLET_2.address}`);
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

function logInfo(message)
{
    log(`ℹ️  ${message}`, 'yellow');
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
const testCases = [];

// Test 1: Successful authentication with Wallet 1
testCases.push({
    name: 'Successful Authentication - Wallet 1',
    test: async () =>
    {
        const nonce = `test-nonce-${Date.now()}-1`;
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
            return { success: true, token: result.data.token, wallet: WALLET_1 };
        } else {
            logError('Wallet 1 authentication failed');
            return { success: false };
        }
    }
});

// Test 2: Successful authentication with Wallet 2
testCases.push({
    name: 'Successful Authentication - Wallet 2',
    test: async () =>
    {
        const nonce = `test-nonce-${Date.now()}-2`;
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
            return { success: true, token: result.data.token, wallet: WALLET_2 };
        } else {
            logError('Wallet 2 authentication failed');
            return { success: false };
        }
    }
});

// Test 3: Address mismatch - Sign with Wallet 1, send Wallet 2 address
testCases.push({
    name: 'Address Mismatch Attack',
    test: async () =>
    {
        const nonce = `test-nonce-${Date.now()}-3`;
        const signature = await generateSignature(WALLET_1.wallet, nonce); // Sign with wallet 1

        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                address: WALLET_2.address, // But claim to be wallet 2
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
});

// Test 4: Empty signature
testCases.push({
    name: 'Empty Signature',
    test: async () =>
    {
        const nonce = `test-nonce-${Date.now()}-4`;

        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                address: WALLET_1.address,
                signature: '', // Empty signature
                nonce: nonce
            })
        });

        if (result.status === 400 || (result.status === 401 && !result.data.success)) {
            logSuccess('Empty signature correctly rejected');
            return { success: true };
        } else {
            logError('Empty signature was accepted - SECURITY VULNERABILITY!');
            return { success: false };
        }
    }
});

// Test 5: Missing signature
testCases.push({
    name: 'Missing Signature',
    test: async () =>
    {
        const nonce = `test-nonce-${Date.now()}-5`;

        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                address: WALLET_1.address,
                // signature missing
                nonce: nonce
            })
        });

        if (result.status === 400 && !result.data.success) {
            logSuccess('Missing signature correctly rejected');
            return { success: true };
        } else {
            logError('Missing signature was accepted - SECURITY VULNERABILITY!');
            return { success: false };
        }
    }
});

// Test 6: Invalid signature format
testCases.push({
    name: 'Invalid Signature Format',
    test: async () =>
    {
        const nonce = `test-nonce-${Date.now()}-6`;

        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                address: WALLET_1.address,
                signature: 'invalid-signature-format',
                nonce: nonce
            })
        });

        if (result.status === 401 && !result.data.success) {
            logSuccess('Invalid signature format correctly rejected');
            return { success: true };
        } else {
            logError('Invalid signature format was accepted - SECURITY VULNERABILITY!');
            return { success: false };
        }
    }
});

// Test 7: Missing address
testCases.push({
    name: 'Missing Address',
    test: async () =>
    {
        const nonce = `test-nonce-${Date.now()}-7`;
        const signature = await generateSignature(WALLET_1.wallet, nonce);

        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                // address missing
                signature: signature,
                nonce: nonce
            })
        });

        if (result.status === 400 && !result.data.success) {
            logSuccess('Missing address correctly rejected');
            return { success: true };
        } else {
            logError('Missing address was accepted - SECURITY VULNERABILITY!');
            return { success: false };
        }
    }
});

// Test 8: Missing nonce
testCases.push({
    name: 'Missing Nonce',
    test: async () =>
    {
        const nonce = `test-nonce-${Date.now()}-8`;
        const signature = await generateSignature(WALLET_1.wallet, nonce);

        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                address: WALLET_1.address,
                signature: signature
                // nonce missing
            })
        });

        if (result.status === 400 && !result.data.success) {
            logSuccess('Missing nonce correctly rejected');
            return { success: true };
        } else {
            logError('Missing nonce was accepted - SECURITY VULNERABILITY!');
            return { success: false };
        }
    }
});

// Test 9: Invalid address format
testCases.push({
    name: 'Invalid Address Format',
    test: async () =>
    {
        const nonce = `test-nonce-${Date.now()}-9`;
        const signature = await generateSignature(WALLET_1.wallet, nonce);

        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                address: 'invalid-address-format',
                signature: signature,
                nonce: nonce
            })
        });

        if (result.status === 400 && !result.data.success) {
            logSuccess('Invalid address format correctly rejected');
            return { success: true };
        } else {
            logError('Invalid address format was accepted - SECURITY VULNERABILITY!');
            return { success: false };
        }
    }
});

// Test 10: Wrong nonce (sign with different nonce than sent)
testCases.push({
    name: 'Wrong Nonce Attack',
    test: async () =>
    {
        const correctNonce = `test-nonce-${Date.now()}-10`;
        const wrongNonce = `test-nonce-${Date.now()}-10-wrong`;
        const signature = await generateSignature(WALLET_1.wallet, wrongNonce); // Sign wrong nonce

        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                address: WALLET_1.address,
                signature: signature,
                nonce: correctNonce // Send correct nonce
            })
        });

        if (result.status === 401 && !result.data.success) {
            logSuccess('Wrong nonce correctly detected and blocked');
            return { success: true };
        } else {
            logError('Wrong nonce attack succeeded - SECURITY VULNERABILITY!');
            return { success: false };
        }
    }
});

// Test 11: Session validation with valid token
testCases.push({
    name: 'Session Validation - Valid Token',
    test: async (context) =>
    {
        if (!context.validToken) {
            logError('No valid token available from previous tests');
            return { success: false };
        }

        const result = await apiRequest('/auth/session', {
            headers: {
                'Authorization': `Bearer ${context.validToken}`
            }
        });

        if (result.status === 200 && result.data.success && result.data.user) {
            logSuccess('Valid token correctly accepted');
            return { success: true };
        } else {
            logError('Valid token was rejected');
            return { success: false };
        }
    }
});

// Test 12: Session validation with invalid token
testCases.push({
    name: 'Session Validation - Invalid Token',
    test: async () =>
    {
        const result = await apiRequest('/auth/session', {
            headers: {
                'Authorization': 'Bearer invalid-token-12345'
            }
        });

        if (result.status === 401 && !result.data.success) {
            logSuccess('Invalid token correctly rejected');
            return { success: true };
        } else {
            logError('Invalid token was accepted - SECURITY VULNERABILITY!');
            return { success: false };
        }
    }
});

// Test 13: Session validation without token
testCases.push({
    name: 'Session Validation - No Token',
    test: async () =>
    {
        const result = await apiRequest('/auth/session');

        if (result.status === 401 && !result.data.success) {
            logSuccess('Missing token correctly rejected');
            return { success: true };
        } else {
            logError('Missing token was accepted - SECURITY VULNERABILITY!');
            return { success: false };
        }
    }
});

// Test 14: Case sensitivity test
testCases.push({
    name: 'Address Case Sensitivity',
    test: async () =>
    {
        const nonce = `test-nonce-${Date.now()}-14`;
        const signature = await generateSignature(WALLET_1.wallet, nonce);

        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                address: WALLET_1.address.toUpperCase(), // Send uppercase address
                signature: signature,
                nonce: nonce
            })
        });

        if (result.status === 200 && result.data.success) {
            logSuccess('Address case insensitivity working correctly');
            return { success: true };
        } else {
            logError('Address case sensitivity issue detected');
            return { success: false };
        }
    }
});

// Test 15: Logout functionality
testCases.push({
    name: 'Logout Functionality',
    test: async (context) =>
    {
        if (!context.validWallet) {
            logError('No valid wallet available from previous tests');
            return { success: false };
        }

        const result = await apiRequest('/auth/logout', {
            method: 'POST',
            body: JSON.stringify({
                address: context.validWallet.address
            })
        });

        if (result.status === 200 && result.data.success) {
            logSuccess('Logout successful');
            return { success: true };
        } else {
            logError('Logout failed');
            return { success: false };
        }
    }
});

// Main test runner
async function runAuthTests()
{
    let passedTests = 0;
    let totalTests = testCases.length;
    let context = {};

    try {
        for (let i = 0; i < testCases.length; i++) {
            const testCase = testCases[i];
            logTest(i + 1, testCase.name);

            try {
                const result = await testCase.test(context);

                if (result.success) {
                    passedTests++;

                    // Store context for later tests
                    if (result.token && !context.validToken) {
                        context.validToken = result.token;
                    }
                    if (result.wallet && !context.validWallet) {
                        context.validWallet = result.wallet;
                    }
                }

            } catch (error) {
                logError(`Test ${i + 1} threw an exception: ${error.message}`);
            }
        }

        console.log('\n' + '='.repeat(50));
        log(`📊 Test Results: ${passedTests}/${totalTests} tests passed`,
            passedTests === totalTests ? 'green' : 'red');

        if (passedTests === totalTests) {
            logSuccess('🎉 All authentication security tests passed!');
        } else {
            logError(`⚠️  ${totalTests - passedTests} tests failed - security issues detected!`);
        }

        // Session and IP information
        console.log('\n📍 Session & IP Information:');
        logInfo('Current implementation:');
        logInfo('- Sessions are stored in-memory by wallet address');
        logInfo('- No IP binding - sessions work from any IP');
        logInfo('- JWT tokens contain wallet address and login time');
        logInfo('- Sessions persist until server restart or manual logout');
        logInfo('- Multiple simultaneous sessions from same wallet are allowed');

        console.log('\n🔒 Security Recommendations:');
        logInfo('1. Consider IP binding for enhanced security');
        logInfo('2. Implement session expiration (currently 24h via JWT)');
        logInfo('3. Add rate limiting on login attempts');
        logInfo('4. Consider device fingerprinting for suspicious activity');
        logInfo('5. Log all authentication attempts for monitoring');

    } catch (error) {
        logError(`Test suite failed: ${error.message}`);
    }
}

// Check if fetch is available
if (typeof fetch === 'undefined') {
    logError('This test requires Node.js 18+ or you need to install node-fetch');
    process.exit(1);
}

// Run the tests
runAuthTests();
