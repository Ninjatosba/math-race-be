#!/usr/bin/env node

/**
 * Authentication Test Suite - Session Management
 * 
 * Tests session validation, token expiration, and logout functionality
 */

const { WALLET_1, generateSignature, apiRequest } = require('./wallet-authentication.test.js');

const API_BASE = 'http://localhost:3000/api';

console.log('🎫 Session Management Test Suite');
console.log('===============================');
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

// Session management tests
const sessionTests = [
    {
        name: 'Valid Token Session Check',
        test: async (context) =>
        {
            if (!context.validToken) {
                logError('No valid token available');
                return { success: false };
            }

            const result = await apiRequest('/auth/session', {
                headers: { 'Authorization': `Bearer ${context.validToken}` }
            });

            if (result.status === 200 && result.data.success && result.data.user) {
                logSuccess('Valid token session check passed');
                return { success: true };
            } else {
                logError('Valid token was rejected');
                return { success: false };
            }
        }
    },
    {
        name: 'Invalid Token Rejection',
        test: async () =>
        {
            const result = await apiRequest('/auth/session', {
                headers: { 'Authorization': 'Bearer invalid-token-123' }
            });

            if (result.status === 401 && !result.data.success) {
                logSuccess('Invalid token correctly rejected');
                return { success: true };
            } else {
                logError('Invalid token was accepted - SECURITY VULNERABILITY!');
                return { success: false };
            }
        }
    },
    {
        name: 'Missing Token Rejection',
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
    },
    {
        name: 'Malformed Authorization Header',
        test: async () =>
        {
            const result = await apiRequest('/auth/session', {
                headers: { 'Authorization': 'InvalidFormat token123' }
            });

            if (result.status === 401 && !result.data.success) {
                logSuccess('Malformed authorization header correctly rejected');
                return { success: true };
            } else {
                logError('Malformed authorization header was accepted');
                return { success: false };
            }
        }
    },
    {
        name: 'Logout Functionality',
        test: async (context) =>
        {
            if (!context.testWallet) {
                logError('No test wallet available');
                return { success: false };
            }

            const result = await apiRequest('/auth/logout', {
                method: 'POST',
                body: JSON.stringify({
                    address: context.testWallet.address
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
    },
    {
        name: 'Token Invalid After Logout',
        test: async (context) =>
        {
            if (!context.validToken) {
                logError('No token to test after logout');
                return { success: false };
            }

            // Try to use token after logout
            const result = await apiRequest('/auth/session', {
                headers: { 'Authorization': `Bearer ${context.validToken}` }
            });

            if (result.status === 401 && !result.data.success) {
                logSuccess('Token correctly invalidated after logout');
                return { success: true };
            } else {
                logError('Token still valid after logout - SECURITY ISSUE!');
                return { success: false };
            }
        }
    }
];

// Helper function to get a fresh token
async function getFreshToken()
{
    const nonce = `session-test-${Date.now()}`;
    const signature = await generateSignature(WALLET_1.wallet, nonce);

    const result = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
            address: WALLET_1.address,
            signature: signature,
            nonce: nonce
        })
    });

    if (result.status === 200 && result.data.success) {
        return result.data.token;
    }
    return null;
}

// Run session tests
async function runSessionTests()
{
    let passedTests = 0;
    let totalTests = sessionTests.length;

    // Get a fresh token for testing
    log('Getting fresh authentication token for session tests...', 'yellow');
    const validToken = await getFreshToken();

    if (!validToken) {
        logError('Failed to get authentication token for session tests');
        return false;
    }

    const context = {
        validToken: validToken,
        testWallet: WALLET_1
    };

    for (let i = 0; i < sessionTests.length; i++) {
        const test = sessionTests[i];
        logTest(i + 1, test.name);

        try {
            const result = await test.test(context);
            if (result.success) {
                passedTests++;
            }
        } catch (error) {
            logError(`Test ${i + 1} threw an exception: ${error.message}`);
        }
    }

    console.log('\n' + '='.repeat(50));
    log(`📊 Session Test Results: ${passedTests}/${totalTests} tests passed`,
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
    runSessionTests
};

// Run tests if called directly
if (require.main === module) {
    runSessionTests();
}
