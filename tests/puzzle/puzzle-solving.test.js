#!/usr/bin/env node

/**
 * Puzzle Test Suite - Puzzle Solving
 * 
 * Tests puzzle generation, solving, validation, and progression
 */

const { WALLET_1, generateSignature, apiRequest } = require('../auth/wallet-authentication.test.js');
const { getAuthToken } = require('../race/create-race.test.js');
const { createTestRace } = require('../race/join-race.test.js');

const API_BASE = 'http://localhost:3000/api';

console.log('🧩 Puzzle Solving Test Suite');
console.log('===========================');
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

// Helper function to start a ghost race and get puzzle
async function startGhostRaceAndGetPuzzle(authToken)
{
    // Create ghost race
    const raceId = await createTestRace(authToken, true);
    if (!raceId) return null;

    // Start race
    const startResult = await apiRequest('/race/startRace', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${authToken}` },
        body: JSON.stringify({ raceId: raceId })
    });

    if (startResult.status === 200 && startResult.data.success && startResult.data.puzzle) {
        return {
            raceId: raceId,
            puzzle: startResult.data.puzzle
        };
    }
    return null;
}

// Helper function to calculate puzzle answer
function calculateAnswer(question)
{
    if (question.includes('+')) {
        const [a, b] = question.split('+').map(n => parseInt(n.trim()));
        return a + b;
    } else if (question.includes('-')) {
        const [a, b] = question.split('-').map(n => parseInt(n.trim()));
        return a - b;
    } else if (question.includes('×')) {
        const [a, b] = question.split('×').map(n => parseInt(n.trim()));
        return a * b;
    }
    return null;
}

// Puzzle solving tests
const puzzleSolvingTests = [
    {
        name: 'Get Current Puzzle from Started Race',
        test: async (context) =>
        {
            if (!context.authToken) {
                logError('Missing authentication token');
                return { success: false };
            }

            const raceData = await startGhostRaceAndGetPuzzle(context.authToken);
            if (!raceData) {
                logError('Failed to start race and get initial puzzle');
                return { success: false };
            }

            // Get current puzzle via API
            const result = await apiRequest(`/puzzle/puzzle/${raceData.raceId}`, {
                headers: { 'Authorization': `Bearer ${context.authToken}` }
            });

            if (result.status === 200 && result.data.success && result.data.puzzle) {
                const puzzle = result.data.puzzle;

                if (puzzle.id && puzzle.question && puzzle.difficulty && puzzle.timeLimit) {
                    logSuccess('Current puzzle retrieved successfully with all properties');
                    context.testRaceId = raceData.raceId;
                    context.currentPuzzle = puzzle;
                    return { success: true };
                } else {
                    logError('Puzzle missing required properties');
                    return { success: false };
                }
            } else {
                logError('Failed to get current puzzle');
                return { success: false };
            }
        }
    },
    {
        name: 'Solve Puzzle with Correct Answer',
        test: async (context) =>
        {
            if (!context.authToken || !context.testRaceId || !context.currentPuzzle) {
                logError('Missing required context for puzzle solving');
                return { success: false };
            }

            const puzzle = context.currentPuzzle;
            const correctAnswer = calculateAnswer(puzzle.question);

            if (correctAnswer === null) {
                logError('Could not calculate answer for puzzle');
                return { success: false };
            }

            log(`Solving puzzle: ${puzzle.question} = ${correctAnswer}`, 'yellow');

            const result = await apiRequest('/puzzle/solvePuzzle', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.authToken}` },
                body: JSON.stringify({
                    raceId: context.testRaceId,
                    answer: correctAnswer
                })
            });

            if (result.status === 200 && result.data.success) {
                if (result.data.raceFinished) {
                    logSuccess('Puzzle solved correctly and race finished!');
                    return { success: true };
                } else if (result.data.nextPuzzle) {
                    logSuccess('Puzzle solved correctly, next puzzle generated');
                    context.currentPuzzle = result.data.nextPuzzle;
                    return { success: true };
                } else {
                    logError('Puzzle solved but no next puzzle or race finish indication');
                    return { success: false };
                }
            } else {
                logError('Failed to solve puzzle with correct answer');
                return { success: false };
            }
        }
    },
    {
        name: 'Reject Incorrect Answer',
        test: async (context) =>
        {
            if (!context.authToken || !context.testRaceId || !context.currentPuzzle) {
                logError('Missing required context for puzzle solving');
                return { success: false };
            }

            const puzzle = context.currentPuzzle;
            const correctAnswer = calculateAnswer(puzzle.question);
            const wrongAnswer = correctAnswer ? correctAnswer + 999 : 999;

            log(`Submitting wrong answer: ${puzzle.question} = ${wrongAnswer} (should be ${correctAnswer})`, 'yellow');

            const result = await apiRequest('/puzzle/solvePuzzle', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.authToken}` },
                body: JSON.stringify({
                    raceId: context.testRaceId,
                    answer: wrongAnswer
                })
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Incorrect answer correctly rejected');
                return { success: true };
            } else {
                logError('Incorrect answer was accepted - LOGIC ERROR!');
                return { success: false };
            }
        }
    },
    {
        name: 'Cannot Get Puzzle from Non-started Race',
        test: async (context) =>
        {
            if (!context.authToken) {
                logError('Missing authentication token');
                return { success: false };
            }

            // Create but don't start a race
            const raceId = await createTestRace(context.authToken, true);
            if (!raceId) {
                logError('Failed to create race');
                return { success: false };
            }

            const result = await apiRequest(`/puzzle/puzzle/${raceId}`, {
                headers: { 'Authorization': `Bearer ${context.authToken}` }
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Puzzle request from non-started race correctly rejected');
                return { success: true };
            } else {
                logError('Puzzle request from non-started race was allowed - LOGIC ERROR!');
                return { success: false };
            }
        }
    },
    {
        name: 'Cannot Get Puzzle Without Authentication',
        test: async (context) =>
        {
            if (!context.testRaceId) {
                logError('Missing race ID for test');
                return { success: false };
            }

            const result = await apiRequest(`/puzzle/puzzle/${context.testRaceId}`);

            if (result.status === 401 && !result.data.success) {
                logSuccess('Unauthenticated puzzle request correctly rejected');
                return { success: true };
            } else {
                logError('Unauthenticated puzzle request was allowed - SECURITY ISSUE!');
                return { success: false };
            }
        }
    },
    {
        name: 'Cannot Solve Puzzle Without Authentication',
        test: async (context) =>
        {
            if (!context.testRaceId) {
                logError('Missing race ID for test');
                return { success: false };
            }

            const result = await apiRequest('/puzzle/solvePuzzle', {
                method: 'POST',
                body: JSON.stringify({
                    raceId: context.testRaceId,
                    answer: 42
                })
            });

            if (result.status === 401 && !result.data.success) {
                logSuccess('Unauthenticated puzzle solve correctly rejected');
                return { success: true };
            } else {
                logError('Unauthenticated puzzle solve was allowed - SECURITY ISSUE!');
                return { success: false };
            }
        }
    },
    {
        name: 'Missing Answer Validation',
        test: async (context) =>
        {
            if (!context.authToken || !context.testRaceId) {
                logError('Missing required context');
                return { success: false };
            }

            const result = await apiRequest('/puzzle/solvePuzzle', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.authToken}` },
                body: JSON.stringify({
                    raceId: context.testRaceId
                    // Missing answer
                })
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Missing answer correctly rejected');
                return { success: true };
            } else {
                logError('Missing answer was accepted - VALIDATION ERROR!');
                return { success: false };
            }
        }
    },
    {
        name: 'Invalid Answer Type Validation',
        test: async (context) =>
        {
            if (!context.authToken || !context.testRaceId) {
                logError('Missing required context');
                return { success: false };
            }

            const result = await apiRequest('/puzzle/solvePuzzle', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.authToken}` },
                body: JSON.stringify({
                    raceId: context.testRaceId,
                    answer: "not-a-number"
                })
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Invalid answer type correctly rejected');
                return { success: true };
            } else {
                logError('Invalid answer type was accepted - VALIDATION ERROR!');
                return { success: false };
            }
        }
    },
    {
        name: 'Puzzle Difficulty Progression',
        test: async (context) =>
        {
            if (!context.authToken) {
                logError('Missing authentication token');
                return { success: false };
            }

            // Start a new race for progression test
            const raceData = await startGhostRaceAndGetPuzzle(context.authToken);
            if (!raceData) {
                logError('Failed to start new race for progression test');
                return { success: false };
            }

            const initialDifficulty = raceData.puzzle.difficulty;
            let currentPuzzle = raceData.puzzle;
            let progressionRaceId = raceData.raceId;

            // Solve multiple puzzles and check difficulty progression
            for (let i = 0; i < 3; i++) {
                const correctAnswer = calculateAnswer(currentPuzzle.question);
                if (correctAnswer === null) {
                    logError('Could not calculate answer for progression test');
                    return { success: false };
                }

                const solveResult = await apiRequest('/puzzle/solvePuzzle', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${context.authToken}` },
                    body: JSON.stringify({
                        raceId: progressionRaceId,
                        answer: correctAnswer
                    })
                });

                if (solveResult.status !== 200 || !solveResult.data.success) {
                    if (solveResult.data.raceFinished) {
                        logSuccess('Race finished during progression test - this is valid');
                        return { success: true };
                    }
                    logError('Failed to solve puzzle during progression test');
                    return { success: false };
                }

                if (solveResult.data.nextPuzzle) {
                    currentPuzzle = solveResult.data.nextPuzzle;
                } else if (solveResult.data.raceFinished) {
                    logSuccess('Race finished during progression test - this is valid');
                    return { success: true };
                }
            }

            // Check if difficulty increased or stayed reasonable
            if (currentPuzzle.difficulty >= initialDifficulty) {
                logSuccess('Puzzle difficulty progression working correctly');
                return { success: true };
            } else {
                logError('Puzzle difficulty did not progress properly');
                return { success: false };
            }
        }
    }
];

// Run puzzle solving tests
async function runPuzzleSolvingTests()
{
    let passedTests = 0;
    let totalTests = puzzleSolvingTests.length;

    // Get authentication token
    log('Getting authentication token for puzzle solving tests...', 'yellow');
    const authToken = await getAuthToken(WALLET_1.wallet);

    if (!authToken) {
        logError('Failed to get authentication token for puzzle solving tests');
        return false;
    }

    const context = {
        authToken: authToken,
        wallet: WALLET_1
    };

    for (let i = 0; i < puzzleSolvingTests.length; i++) {
        const test = puzzleSolvingTests[i];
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
    log(`📊 Puzzle Solving Test Results: ${passedTests}/${totalTests} tests passed`,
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
    runPuzzleSolvingTests,
    startGhostRaceAndGetPuzzle,
    calculateAnswer
};

// Run tests if called directly
if (require.main === module) {
    runPuzzleSolvingTests();
}
