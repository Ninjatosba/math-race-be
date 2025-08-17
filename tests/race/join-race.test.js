#!/usr/bin/env node

/**
 * Race Test Suite - Race Joining
 * 
 * Tests race joining functionality, validation, and edge cases
 */

const { WALLET_1, WALLET_2, generateSignature, apiRequest } = require('../auth/wallet-authentication.test.js');
const { getAuthToken } = require('./create-race.test.js');

const API_BASE = 'http://localhost:3000/api';

console.log('🤝 Race Joining Test Suite');
console.log('=========================');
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

// Helper function to create a race for testing
async function createTestRace(authToken, isGhostRace = false)
{
    const result = await apiRequest('/race/createRace', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${authToken}` },
        body: JSON.stringify({
            isGhostRace: isGhostRace
        })
    });

    if (result.status === 201 && result.data.success) {
        return result.data.race.id;
    }
    return null;
}

// Race joining tests
const raceJoiningTests = [
    {
        name: 'Join Regular Race Successfully',
        test: async (context) =>
        {
            if (!context.wallet1Token || !context.wallet2Token) {
                logError('Missing authentication tokens');
                return { success: false };
            }

            // Create a race with wallet 1
            const raceId = await createTestRace(context.wallet1Token, false);
            if (!raceId) {
                logError('Failed to create test race');
                return { success: false };
            }

            // Join race with wallet 2
            const result = await apiRequest('/race/joinRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet2Token}` },
                body: JSON.stringify({
                    raceId: raceId
                })
            });

            if (result.status === 200 && result.data.success && result.data.race) {
                const race = result.data.race;

                if (race.participants.length === 2) {
                    const participant2 = race.participants.find(p => p.address === WALLET_2.address.toLowerCase());
                    if (participant2 && participant2.position === 0 && participant2.speed === 1) {
                        logSuccess('Successfully joined race with correct participant properties');
                        return { success: true, joinedRaceId: raceId };
                    } else {
                        logError('Joined participant has incorrect properties');
                        return { success: false };
                    }
                } else {
                    logError('Race does not have correct participant count after joining');
                    return { success: false };
                }
            } else {
                logError('Failed to join race');
                return { success: false };
            }
        }
    },
    {
        name: 'Cannot Join Non-existent Race',
        test: async (context) =>
        {
            if (!context.wallet2Token) {
                logError('Missing authentication token');
                return { success: false };
            }

            const fakeRaceId = 'non-existent-race-id-12345';

            const result = await apiRequest('/race/joinRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet2Token}` },
                body: JSON.stringify({
                    raceId: fakeRaceId
                })
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Non-existent race join correctly rejected');
                return { success: true };
            } else {
                logError('Non-existent race join was allowed - LOGIC ERROR!');
                return { success: false };
            }
        }
    },
    {
        name: 'Cannot Join Own Race',
        test: async (context) =>
        {
            if (!context.wallet1Token) {
                logError('Missing authentication token');
                return { success: false };
            }

            // Create a race with wallet 1
            const raceId = await createTestRace(context.wallet1Token, false);
            if (!raceId) {
                logError('Failed to create test race');
                return { success: false };
            }

            // Try to join own race with wallet 1
            const result = await apiRequest('/race/joinRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet1Token}` },
                body: JSON.stringify({
                    raceId: raceId
                })
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Self-join correctly rejected');
                return { success: true };
            } else {
                logError('Self-join was allowed - LOGIC ERROR!');
                return { success: false };
            }
        }
    },
    {
        name: 'Cannot Join Without Authentication',
        test: async (context) =>
        {
            if (!context.wallet1Token) {
                logError('Missing authentication token for race creation');
                return { success: false };
            }

            // Create a race
            const raceId = await createTestRace(context.wallet1Token, false);
            if (!raceId) {
                logError('Failed to create test race');
                return { success: false };
            }

            // Try to join without token
            const result = await apiRequest('/race/joinRace', {
                method: 'POST',
                body: JSON.stringify({
                    raceId: raceId
                })
            });

            if (result.status === 401 && !result.data.success) {
                logSuccess('Unauthenticated join correctly rejected');
                return { success: true };
            } else {
                logError('Unauthenticated join was allowed - SECURITY ISSUE!');
                return { success: false };
            }
        }
    },
    {
        name: 'Cannot Join Race Twice',
        test: async (context) =>
        {
            if (!context.wallet1Token || !context.wallet2Token) {
                logError('Missing authentication tokens');
                return { success: false };
            }

            // Create a race with wallet 1
            const raceId = await createTestRace(context.wallet1Token, false);
            if (!raceId) {
                logError('Failed to create test race');
                return { success: false };
            }

            // Join race with wallet 2 (first time)
            const result1 = await apiRequest('/race/joinRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet2Token}` },
                body: JSON.stringify({
                    raceId: raceId
                })
            });

            if (result1.status !== 200 || !result1.data.success) {
                logError('Failed to join race for duplicate test');
                return { success: false };
            }

            // Try to join same race again with wallet 2
            const result2 = await apiRequest('/race/joinRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet2Token}` },
                body: JSON.stringify({
                    raceId: raceId
                })
            });

            if (result2.status === 400 && !result2.data.success) {
                logSuccess('Duplicate join correctly rejected');
                return { success: true };
            } else {
                logError('Duplicate join was allowed - LOGIC ERROR!');
                return { success: false };
            }
        }
    },
    {
        name: 'Missing Race ID Validation',
        test: async (context) =>
        {
            if (!context.wallet2Token) {
                logError('Missing authentication token');
                return { success: false };
            }

            const result = await apiRequest('/race/joinRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet2Token}` },
                body: JSON.stringify({
                    // Missing raceId
                })
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Missing race ID correctly rejected');
                return { success: true };
            } else {
                logError('Missing race ID was accepted - VALIDATION ERROR!');
                return { success: false };
            }
        }
    }
];

// Run race joining tests
async function runRaceJoiningTests()
{
    let passedTests = 0;
    let totalTests = raceJoiningTests.length;

    // Get authentication tokens for both wallets
    log('Getting authentication tokens for race joining tests...', 'yellow');
    const wallet1Token = await getAuthToken(WALLET_1.wallet);
    const wallet2Token = await getAuthToken(WALLET_2.wallet);

    if (!wallet1Token || !wallet2Token) {
        logError('Failed to get authentication tokens for race joining tests');
        return false;
    }

    const context = {
        wallet1Token: wallet1Token,
        wallet2Token: wallet2Token,
        wallet1: WALLET_1,
        wallet2: WALLET_2
    };

    for (let i = 0; i < raceJoiningTests.length; i++) {
        const test = raceJoiningTests[i];
        logTest(i + 1, test.name);

        try {
            const result = await test.test(context);
            if (result.success) {
                passedTests++;

                // Store joined race ID for potential use in other tests
                if (result.joinedRaceId) context.joinedRaceId = result.joinedRaceId;
            }
        } catch (error) {
            logError(`Test ${i + 1} threw an exception: ${error.message}`);
        }
    }

    console.log('\n' + '='.repeat(50));
    log(`📊 Race Joining Test Results: ${passedTests}/${totalTests} tests passed`,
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
    runRaceJoiningTests,
    createTestRace
};

// Run tests if called directly
if (require.main === module) {
    runRaceJoiningTests();
}
