#!/usr/bin/env node

/**
 * Race Test Suite - Race Creation
 * 
 * Tests race creation functionality, validation, and permissions
 */

const { WALLET_1, WALLET_2, generateSignature, apiRequest } = require('../auth/wallet-authentication.test.js');

const API_BASE = 'http://localhost:3000/api';

console.log('🏁 Race Creation Test Suite');
console.log('==========================');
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

// Helper function to get authentication token
async function getAuthToken(wallet)
{
    const nonce = `race-test-${Date.now()}`;
    const signature = await generateSignature(wallet, nonce);

    const result = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
            address: wallet.address,
            signature: signature,
            nonce: nonce
        })
    });

    if (result.status === 200 && result.data.success) {
        return result.data.token;
    }
    return null;
}

// Race creation tests
const raceCreationTests = [
    {
        name: 'Create Regular Race',
        test: async (context) =>
        {
            if (!context.authToken) {
                logError('No auth token available');
                return { success: false };
            }

            const result = await apiRequest('/race/createRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.authToken}` },
                body: JSON.stringify({
                    isGhostRace: false
                })
            });

            if (result.status === 201 && result.data.success && result.data.race) {
                const race = result.data.race;
                logSuccess(`Regular race created with ID: ${race.id}`);

                // Validate race properties
                if (race.creator === WALLET_1.address.toLowerCase() &&
                    race.status === 'waiting' &&
                    race.participants.length === 1 &&
                    race.isGhostRace === false) {
                    logSuccess('Race properties are correct');
                    return { success: true, raceId: race.id };
                } else {
                    logError('Race properties are incorrect');
                    return { success: false };
                }
            } else {
                logError('Failed to create regular race');
                return { success: false };
            }
        }
    },
    {
        name: 'Create Ghost Race',
        test: async (context) =>
        {
            if (!context.authToken) {
                logError('No auth token available');
                return { success: false };
            }

            const result = await apiRequest('/race/createRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.authToken}` },
                body: JSON.stringify({
                    isGhostRace: true
                })
            });

            if (result.status === 201 && result.data.success && result.data.race) {
                const race = result.data.race;
                logSuccess(`Ghost race created with ID: ${race.id}`);

                // Validate ghost race properties
                if (race.isGhostRace === true &&
                    race.status === 'waiting' &&
                    race.participants.length === 1) {
                    logSuccess('Ghost race properties are correct');
                    return { success: true, ghostRaceId: race.id };
                } else {
                    logError('Ghost race properties are incorrect');
                    return { success: false };
                }
            } else {
                logError('Failed to create ghost race');
                return { success: false };
            }
        }
    },
    {
        name: 'Create Race Without Authentication',
        test: async () =>
        {
            const result = await apiRequest('/race/createRace', {
                method: 'POST',
                body: JSON.stringify({
                    isGhostRace: false
                })
            });

            if (result.status === 401 && !result.data.success) {
                logSuccess('Unauthenticated race creation correctly rejected');
                return { success: true };
            } else {
                logError('Unauthenticated race creation was allowed - SECURITY ISSUE!');
                return { success: false };
            }
        }
    },
    {
        name: 'Create Race With Invalid Token',
        test: async () =>
        {
            const result = await apiRequest('/race/createRace', {
                method: 'POST',
                headers: { 'Authorization': 'Bearer invalid-token-123' },
                body: JSON.stringify({
                    isGhostRace: false
                })
            });

            if (result.status === 403 && !result.data.success) {
                logSuccess('Invalid token race creation correctly rejected');
                return { success: true };
            } else {
                logError('Invalid token race creation was allowed - SECURITY ISSUE!');
                return { success: false };
            }
        }
    },
    {
        name: 'Race Creator Automatically Added as Participant',
        test: async (context) =>
        {
            if (!context.authToken) {
                logError('No auth token available');
                return { success: false };
            }

            const result = await apiRequest('/race/createRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.authToken}` },
                body: JSON.stringify({
                    isGhostRace: false
                })
            });

            if (result.status === 201 && result.data.success && result.data.race) {
                const race = result.data.race;
                const participant = race.participants[0];

                if (participant.address === WALLET_1.address.toLowerCase() &&
                    participant.position === 0 &&
                    participant.speed === 1 &&
                    participant.puzzlesSolved === 0) {
                    logSuccess('Creator correctly added as participant with correct properties');
                    return { success: true };
                } else {
                    logError('Creator participant properties are incorrect');
                    return { success: false };
                }
            } else {
                logError('Failed to create race for participant validation');
                return { success: false };
            }
        }
    },
    {
        name: 'Multiple Races by Same User',
        test: async (context) =>
        {
            if (!context.authToken) {
                logError('No auth token available');
                return { success: false };
            }

            // Create first race
            const result1 = await apiRequest('/race/createRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.authToken}` },
                body: JSON.stringify({
                    isGhostRace: false
                })
            });

            // Create second race
            const result2 = await apiRequest('/race/createRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.authToken}` },
                body: JSON.stringify({
                    isGhostRace: true
                })
            });

            if (result1.status === 201 && result1.data.success &&
                result2.status === 201 && result2.data.success &&
                result1.data.race.id !== result2.data.race.id) {
                logSuccess('Multiple races by same user allowed with unique IDs');
                return { success: true };
            } else {
                logError('Failed to create multiple races by same user');
                return { success: false };
            }
        }
    }
];

// Run race creation tests
async function runRaceCreationTests()
{
    let passedTests = 0;
    let totalTests = raceCreationTests.length;

    // Get authentication token
    log('Getting authentication token for race creation tests...', 'yellow');
    const authToken = await getAuthToken(WALLET_1.wallet);

    if (!authToken) {
        logError('Failed to get authentication token for race creation tests');
        return false;
    }

    const context = {
        authToken: authToken,
        wallet: WALLET_1
    };

    for (let i = 0; i < raceCreationTests.length; i++) {
        const test = raceCreationTests[i];
        logTest(i + 1, test.name);

        try {
            const result = await test.test(context);
            if (result.success) {
                passedTests++;

                // Store race IDs for potential use in other tests
                if (result.raceId) context.regularRaceId = result.raceId;
                if (result.ghostRaceId) context.ghostRaceId = result.ghostRaceId;
            }
        } catch (error) {
            logError(`Test ${i + 1} threw an exception: ${error.message}`);
        }
    }

    console.log('\n' + '='.repeat(50));
    log(`📊 Race Creation Test Results: ${passedTests}/${totalTests} tests passed`,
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
    runRaceCreationTests,
    getAuthToken
};

// Run tests if called directly
if (require.main === module) {
    runRaceCreationTests();
}
