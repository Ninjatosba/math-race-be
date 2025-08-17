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

// Helper function to simulate realistic prime factorization like a real player
// This mimics what players would do - try every number starting from 2
function findPrimeFactors(challengeNumber)
{
    const challenge = parseInt(challengeNumber);

    console.log(`🔍 Starting factorization of ${challenge}...`);
    const startTime = Date.now();

    // Simulate real player behavior - try every possible divisor
    for (let divisor = 2; divisor <= Math.sqrt(challenge); divisor++) {
        // Show progress for larger numbers
        if (divisor % 1000 === 0) {
            const elapsed = (Date.now() - startTime) / 1000;
            console.log(`   Trying divisor ${divisor}... (${elapsed.toFixed(1)}s elapsed)`);
        }

        if (challenge % divisor === 0) {
            const factor1 = divisor;
            const factor2 = challenge / divisor;
            const elapsed = (Date.now() - startTime) / 1000;

            console.log(`✅ Found factors after ${elapsed.toFixed(2)}s: ${factor1} × ${factor2} = ${challenge}`);
            return [factor1, factor2];
        }
    }

    // If no factors found, the number itself is prime
    console.log(`❌ No factors found - ${challenge} appears to be prime`);
    return null;
}

// Helper function to check if a number is prime (for validation)
function isPrime(n)
{
    if (n < 2) return false;
    if (n === 2) return true;
    if (n % 2 === 0) return false;

    for (let i = 3; i * i <= n; i += 2) {
        if (n % i === 0) return false;
    }

    return true;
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

                if (puzzle.id && puzzle.challenge && puzzle.difficulty && puzzle.expectedTime && puzzle.difficultyLevel) {
                    logSuccess('Current puzzle retrieved successfully with all properties');
                    log(`Challenge: Find prime factors of ${puzzle.challenge}`, 'yellow');
                    log(`Difficulty: ${puzzle.difficultyLevel} (level ${puzzle.difficulty})`, 'yellow');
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
            const correctFactors = findPrimeFactors(puzzle.challenge);

            if (correctFactors === null) {
                logError('Could not find prime factors for challenge');
                return { success: false };
            }

            // Verify both factors are prime
            const [factor1, factor2] = correctFactors;
            if (!isPrime(factor1) || !isPrime(factor2)) {
                logError(`Found non-prime factors: ${factor1}, ${factor2}`);
                return { success: false };
            }

            log(`Solving puzzle: ${puzzle.challenge} = ${factor1} × ${factor2}`, 'yellow');

            const result = await apiRequest('/puzzle/solvePuzzle', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.authToken}` },
                body: JSON.stringify({
                    raceId: context.testRaceId,
                    factors: correctFactors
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
                logError('Failed to solve puzzle with correct factors');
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
            const correctFactors = findPrimeFactors(puzzle.challenge);
            const wrongFactors = correctFactors ? [correctFactors[0] + 1, correctFactors[1] + 1] : [123, 456];

            log(`Submitting wrong factors: ${puzzle.challenge} = ${wrongFactors[0]} × ${wrongFactors[1]} (should be ${correctFactors[0]} × ${correctFactors[1]})`, 'yellow');

            const result = await apiRequest('/puzzle/solvePuzzle', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${context.authToken}` },
                body: JSON.stringify({
                    raceId: context.testRaceId,
                    factors: wrongFactors
                })
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Incorrect factors correctly rejected');
                return { success: true };
            } else {
                logError('Incorrect factors were accepted - LOGIC ERROR!');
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
                    factors: [2, 21]  // Invalid: 21 is not prime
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
                    // Missing factors
                })
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Missing factors correctly rejected');
                return { success: true };
            } else {
                logError('Missing factors was accepted - VALIDATION ERROR!');
                return { success: false };
            }
        }
    },
    {
        name: 'Invalid Factors Type Validation',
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
                    factors: "not-an-array"  // Should be an array of 2 numbers
                })
            });

            if (result.status === 400 && !result.data.success) {
                logSuccess('Invalid factors type correctly rejected');
                return { success: true };
            } else {
                logError('Invalid factors type was accepted - VALIDATION ERROR!');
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
                const correctFactors = findPrimeFactors(currentPuzzle.challenge);
                if (correctFactors === null) {
                    logError('Could not find prime factors for progression test');
                    return { success: false };
                }

                log(`Puzzle ${i + 1}: ${currentPuzzle.challenge} = ${correctFactors[0]} × ${correctFactors[1]} (${currentPuzzle.difficultyLevel})`, 'yellow');

                const solveResult = await apiRequest('/puzzle/solvePuzzle', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${context.authToken}` },
                    body: JSON.stringify({
                        raceId: progressionRaceId,
                        factors: correctFactors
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
    },
    {
        name: 'Comprehensive Difficulty Test (All Levels)',
        test: async (context) =>
        {
            if (!context.authToken) {
                logError('Missing authentication token');
                return { success: false };
            }

            // Start a new race for comprehensive difficulty test
            const raceData = await startGhostRaceAndGetPuzzle(context.authToken);
            if (!raceData) {
                logError('Failed to start new race for comprehensive test');
                return { success: false };
            }

            let currentPuzzle = raceData.puzzle;
            let progressionRaceId = raceData.raceId;
            const maxPuzzles = 10; // Test up to difficulty 10 (covers easy → medium → hard)
            
            log('\n🎯 COMPREHENSIVE DIFFICULTY TEST', 'blue');
            log('Testing ALL difficulty levels: easy → medium → hard', 'blue');
            log('⚠️  Warning: Hard puzzles (difficulty 7+) may take 10-60+ seconds each!', 'yellow');
            log('⚠️  Press Ctrl+C if you want to skip this comprehensive test', 'yellow');

            const difficultyStats = {
                easy: { count: 0, totalTime: 0, maxTime: 0 },
                medium: { count: 0, totalTime: 0, maxTime: 0 },
                hard: { count: 0, totalTime: 0, maxTime: 0 }
            };

            // Solve puzzles and track difficulty progression
            for (let i = 0; i < maxPuzzles; i++) {
                const puzzleStartTime = Date.now();
                
                log(`\n🧩 PUZZLE ${i + 1}/${maxPuzzles}:`, 'blue');
                log(`   💎 Challenge: ${currentPuzzle.challenge} (${currentPuzzle.challenge.length} digits)`, 'yellow');
                log(`   📊 Difficulty: ${currentPuzzle.difficulty} (${currentPuzzle.difficultyLevel})`, 'yellow');
                log(`   ⏱️  Expected: ${currentPuzzle.expectedTime}s`, 'yellow');

                // Start factorization
                log(`   🔍 Starting factorization...`, 'yellow');
                const factorStartTime = Date.now();
                
                const correctFactors = findPrimeFactors(currentPuzzle.challenge);
                if (correctFactors === null) {
                    logError('❌ Could not find prime factors');
                    return { success: false };
                }

                const factorTime = (Date.now() - factorStartTime) / 1000;
                log(`   ✅ Factorized: ${correctFactors[0].toLocaleString()} × ${correctFactors[1].toLocaleString()}`, 'green');
                log(`   ⏱️  Solve time: ${factorTime.toFixed(2)}s`, 'green');

                // Track statistics
                const level = currentPuzzle.difficultyLevel;
                difficultyStats[level].count++;
                difficultyStats[level].totalTime += factorTime;
                difficultyStats[level].maxTime = Math.max(difficultyStats[level].maxTime, factorTime);

                // Validate solve time vs expected difficulty
                if (level === 'hard' && factorTime < 1) {
                    log(`   ⚠️  Hard puzzle solved suspiciously fast (${factorTime.toFixed(2)}s)`, 'yellow');
                } else if (level === 'medium' && factorTime > 10) {
                    log(`   ⚠️  Medium puzzle took longer than expected (${factorTime.toFixed(2)}s)`, 'yellow');
                } else if (level === 'hard' && factorTime > 1) {
                    log(`   🎯 Hard puzzle took expected time (${factorTime.toFixed(2)}s) - GOOD!`, 'green');
                }

                // Submit solution
                const solveResult = await apiRequest('/puzzle/solvePuzzle', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${context.authToken}` },
                    body: JSON.stringify({
                        raceId: progressionRaceId,
                        factors: correctFactors
                    })
                });

                if (solveResult.status !== 200 || !solveResult.data.success) {
                    if (solveResult.data.raceFinished) {
                        log(`\n🏁 RACE FINISHED after ${i + 1} puzzles`, 'green');
                        break;
                    }
                    logError(`❌ Failed to submit solution for puzzle ${i + 1}`);
                    return { success: false };
                }

                // Check for next puzzle
                if (solveResult.data.nextPuzzle) {
                    currentPuzzle = solveResult.data.nextPuzzle;
                    log(`   ⬆️  Next difficulty: ${currentPuzzle.difficulty} (${currentPuzzle.difficultyLevel})`, 'blue');
                } else if (solveResult.data.raceFinished) {
                    log(`\n🏁 RACE COMPLETED after ${i + 1} puzzles`, 'green');
                    break;
                } else {
                    logError('❌ No next puzzle and race not finished');
                    return { success: false };
                }

                const totalPuzzleTime = (Date.now() - puzzleStartTime) / 1000;
                log(`   📊 Total puzzle time: ${totalPuzzleTime.toFixed(2)}s`, 'blue');
            }

            // Print comprehensive statistics
            log('\n📈 COMPREHENSIVE TEST RESULTS:', 'green');
            log('=====================================', 'green');
            
            Object.entries(difficultyStats).forEach(([level, stats]) => {
                if (stats.count > 0) {
                    const avgTime = stats.totalTime / stats.count;
                    log(`🏷️  ${level.toUpperCase()}: ${stats.count} puzzles`, 'blue');
                    log(`   Average time: ${avgTime.toFixed(2)}s`, 'yellow');
                    log(`   Max time: ${stats.maxTime.toFixed(2)}s`, 'yellow');
                    log(`   Total time: ${stats.totalTime.toFixed(2)}s`, 'yellow');
                }
            });

            const totalCount = Object.values(difficultyStats).reduce((sum, s) => sum + s.count, 0);
            const totalTime = Object.values(difficultyStats).reduce((sum, s) => sum + s.totalTime, 0);
            
            log(`\n🎯 OVERALL: ${totalCount} puzzles solved in ${totalTime.toFixed(2)}s`, 'green');
            log(`📊 Final difficulty reached: ${currentPuzzle.difficulty} (${currentPuzzle.difficultyLevel})`, 'green');

            // Validate we tested different difficulty levels
            const levelsTestedCount = Object.values(difficultyStats).filter(s => s.count > 0).length;
            if (levelsTestedCount >= 2) {
                logSuccess(`✅ Successfully tested ${levelsTestedCount} difficulty levels`);
                return { success: true };
            } else {
                logError(`❌ Only tested ${levelsTestedCount} difficulty level(s) - need more variety`);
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
    findPrimeFactors,
    isPrime
};

// Run tests if called directly
if (require.main === module) {
    runPuzzleSolvingTests();
}
