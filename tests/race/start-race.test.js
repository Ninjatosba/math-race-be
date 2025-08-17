#!/usr/bin/env node

/**
 * Race Test Suite - Race Starting
 * 
 * Tests race starting functionality, permissions, and puzzle generation
 */

const { WALLET_1, WALLET_2, generateSignature, apiRequest } = require('../auth/wallet-authentication.test.js');
const { getAuthToken } = require('./create-race.test.js');
const { createTestRace } = require('./join-race.test.js');

const API_BASE = 'http://localhost:3000/api';

console.log('🚀 Race Starting Test Suite');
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

// Helper function to create and join a race for testing
async function createAndJoinRace(wallet1Token, wallet2Token)
{
    // Create race with wallet 1
    const raceId = await createTestRace(wallet1Token, false);
    if (!raceId) return null;

    // Join race with wallet 2
    const joinResult = await apiRequest('/race/joinRace', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${wallet2Token}` },
        body: JSON.stringify({ raceId: raceId })
    });

    if (joinResult.status === 200 && joinResult.data.success) {
        return raceId;
    }
    return null;
}

// Race starting tests
const raceStartingTests = [
    {
        name: 'Start Ghost Race Successfully',
        test: async (context) =>
        {
            if (!context.wallet1Token) {
                logError('Missing authentication token');
                return { success: false };
            }

            // Create a ghost race
            const ghostRaceId = await createTestRace(context.wallet1Token, true);
            if (!ghostRaceId) {
                logError('Failed to create ghost race');
                return { success: false };
            }

            // Start the ghost race
            const result = await apiRequest('/race/startRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet1Token}` },
                body: JSON.stringify({
                    raceId: ghostRaceId
                })
            });

            if (result.status === 200 && result.data.success && result.data.puzzle) {
                const puzzle = result.data.puzzle;

                if (puzzle.id && puzzle.question && puzzle.difficulty && puzzle.timeLimit) {
                    logSuccess('Ghost race started successfully with valid puzzle');
                    return { success: true, startedRaceId: ghostRaceId };
                } else {
                    logError('Ghost race started but puzzle is incomplete');
                    return { success: false };
                }
            } else {
                logError('Failed to start ghost race');
                return { success: false };
            }
        }
    },
    {
        name: 'Start Regular Race With Two Players',
        test: async (context) =>
        {
            if (!context.wallet1Token || !context.wallet2Token) {
                logError('Missing authentication tokens');
                return { success: false };
            }

            // Create and join a race
            const raceId = await createAndJoinRace(context.wallet1Token, context.wallet2Token);
            if (!raceId) {
                logError('Failed to create and join race');
                return { success: false };
            }

            // Start the race
            const result = await apiRequest('/race/startRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet1Token}` },
                body: JSON.stringify({
                    raceId: raceId
                })
            });

            if (result.status === 200 && result.data.success && result.data.puzzle) {
                logSuccess('Regular race started successfully with two players');
                return { success: true };
            } else {
                logError('Failed to start regular race with two players');
                return { success: false };
            }
        }
    },
    {
        name: 'Cannot Start Race Without Enough Players',
        test: async (context) =>
        {
            if (!context.wallet1Token) {
                logError('Missing authentication token');
                return { success: false };
            }

            // Create a regular race (only creator, no second player)
            const raceId = await createTestRace(context.wallet1Token, false);
            if (!raceId) {
                logError('Failed to create race');
                return { success: false };
            }

            // Try to start race with only one player
            const result = await apiRequest('/race/startRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet1Token}` },
                body: JSON.stringify({
                    raceId: raceId
                })
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Race start correctly rejected for insufficient players');
                return { success: true };
            } else {
                logError('Race start allowed with insufficient players - LOGIC ERROR!');
                return { success: false };
            }
        }
    },
    {
        name: 'Only Race Creator Can Start Race',
        test: async (context) =>
        {
            if (!context.wallet1Token || !context.wallet2Token) {
                logError('Missing authentication tokens');
                return { success: false };
            }

            // Create and join a race
            const raceId = await createAndJoinRace(context.wallet1Token, context.wallet2Token);
            if (!raceId) {
                logError('Failed to create and join race');
                return { success: false };
            }

            // Try to start race with wallet 2 (not creator)
            const result = await apiRequest('/race/startRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet2Token}` },
                body: JSON.stringify({
                    raceId: raceId
                })
            });

            if (result.status === 403 && !result.data.success) {
                logSuccess('Non-creator start correctly rejected');
                return { success: true };
            } else {
                logError('Non-creator was allowed to start race - PERMISSION ERROR!');
                return { success: false };
            }
        }
    },
    {
        name: 'Cannot Start Non-existent Race',
        test: async (context) =>
        {
            if (!context.wallet1Token) {
                logError('Missing authentication token');
                return { success: false };
            }

            const fakeRaceId = 'non-existent-race-id-12345';

            const result = await apiRequest('/race/startRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet1Token}` },
                body: JSON.stringify({
                    raceId: fakeRaceId
                })
            });

            if (result.status === 404 && !result.data.success) {
                logSuccess('Non-existent race start correctly rejected');
                return { success: true };
            } else {
                logError('Non-existent race start was allowed - VALIDATION ERROR!');
                return { success: false };
            }
        }
    },
    {
        name: 'Cannot Start Race Without Authentication',
        test: async (context) =>
        {
            if (!context.wallet1Token) {
                logError('Missing authentication token for race creation');
                return { success: false };
            }

            // Create a race
            const raceId = await createTestRace(context.wallet1Token, true);
            if (!raceId) {
                logError('Failed to create race');
                return { success: false };
            }

            // Try to start without authentication
            const result = await apiRequest('/race/startRace', {
                method: 'POST',
                body: JSON.stringify({
                    raceId: raceId
                })
            });

            if (result.status === 401 && !result.data.success) {
                logSuccess('Unauthenticated race start correctly rejected');
                return { success: true };
            } else {
                logError('Unauthenticated race start was allowed - SECURITY ISSUE!');
                return { success: false };
            }
        }
    },
    {
        name: 'Missing Race ID Validation',
        test: async (context) =>
        {
            if (!context.wallet1Token) {
                logError('Missing authentication token');
                return { success: false };
            }

            const result = await apiRequest('/race/startRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet1Token}` },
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
    },
    {
        name: 'Cannot Start Already Started Race',
        test: async (context) =>
        {
            if (!context.wallet1Token) {
                logError('Missing authentication token');
                return { success: false };
            }

            // Create a ghost race
            const raceId = await createTestRace(context.wallet1Token, true);
            if (!raceId) {
                logError('Failed to create race');
                return { success: false };
            }

            // Start the race (first time)
            const result1 = await apiRequest('/race/startRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet1Token}` },
                body: JSON.stringify({
                    raceId: raceId
                })
            });

            if (result1.status !== 200 || !result1.data.success) {
                logError('Failed to start race for double-start test');
                return { success: false };
            }

            // Try to start again
            const result2 = await apiRequest('/race/startRace', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.wallet1Token}` },
                body: JSON.stringify({
                    raceId: raceId
                })
            });

            if (result2.status === 400 && !result2.data.success) {
                logSuccess('Double start correctly rejected');
                return { success: true };
            } else {
                logError('Double start was allowed - LOGIC ERROR!');
                return { success: false };
            }
        }
    }
];

// Run race starting tests
async function runRaceStartingTests()
{
    let passedTests = 0;
    let totalTests = raceStartingTests.length;

    // Get authentication tokens for both wallets
    log('Getting authentication tokens for race starting tests...', 'yellow');
    const wallet1Token = await getAuthToken(WALLET_1.wallet);
    const wallet2Token = await getAuthToken(WALLET_2.wallet);

    if (!wallet1Token || !wallet2Token) {
        logError('Failed to get authentication tokens for race starting tests');
        return false;
    }

    const context = {
        wallet1Token: wallet1Token,
        wallet2Token: wallet2Token,
        wallet1: WALLET_1,
        wallet2: WALLET_2
    };

    for (let i = 0; i < raceStartingTests.length; i++) {
        const test = raceStartingTests[i];
        logTest(i + 1, test.name);

        try {
            const result = await test.test(context);
            if (result.success) {
                passedTests++;

                // Store started race ID for potential use in other tests
                if (result.startedRaceId) context.startedRaceId = result.startedRaceId;
            }
        } catch (error) {
            logError(`Test ${i + 1} threw an exception: ${error.message}`);
        }
    }

    console.log('\n' + '='.repeat(50));
    log(`📊 Race Starting Test Results: ${passedTests}/${totalTests} tests passed`,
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
    runRaceStartingTests,
    createAndJoinRace
};

// Run tests if called directly
if (require.main === module) {
    runRaceStartingTests();
}
