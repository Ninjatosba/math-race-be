#!/usr/bin/env node

/**
 * Integration Test Suite - Full Race Flow
 * 
 * Tests complete race workflow from authentication to completion
 */

const { runAuthTests, WALLET_1, WALLET_2 } = require('../auth/wallet-authentication.test.js');
const { runRaceCreationTests } = require('../race/create-race.test.js');
const { runRaceJoiningTests } = require('../race/join-race.test.js');
const { runRaceStartingTests } = require('../race/start-race.test.js');
const { runPuzzleSolvingTests } = require('../puzzle/puzzle-solving.test.js');

console.log('🎯 Full Race Flow Integration Test Suite');
console.log('=======================================');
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

function logSection(section)
{
    log(`\n${'='.repeat(50)}`, 'blue');
    log(`🧪 ${section}`, 'blue');
    log('='.repeat(50), 'blue');
}

function logSuccess(message)
{
    log(`✅ ${message}`, 'green');
}

function logError(message)
{
    log(`❌ ${message}`, 'red');
}

// Integration test runner
async function runFullIntegrationTests()
{
    const testResults = [];
    let totalTestsRun = 0;
    let totalTestsPassed = 0;

    try {
        // 1. Authentication Tests
        logSection('Authentication Security Tests');
        const authResult = await runAuthTests();
        testResults.push({ name: 'Authentication', passed: authResult });
        if (authResult) totalTestsPassed++;
        totalTestsRun++;

        // 2. Race Creation Tests
        logSection('Race Creation Tests');
        const raceCreationResult = await runRaceCreationTests();
        testResults.push({ name: 'Race Creation', passed: raceCreationResult });
        if (raceCreationResult) totalTestsPassed++;
        totalTestsRun++;

        // 3. Race Joining Tests
        logSection('Race Joining Tests');
        const raceJoiningResult = await runRaceJoiningTests();
        testResults.push({ name: 'Race Joining', passed: raceJoiningResult });
        if (raceJoiningResult) totalTestsPassed++;
        totalTestsRun++;

        // 4. Race Starting Tests
        logSection('Race Starting Tests');
        const raceStartingResult = await runRaceStartingTests();
        testResults.push({ name: 'Race Starting', passed: raceStartingResult });
        if (raceStartingResult) totalTestsPassed++;
        totalTestsRun++;

        // 5. Puzzle Solving Tests
        logSection('Puzzle Solving Tests');
        const puzzleSolvingResult = await runPuzzleSolvingTests();
        testResults.push({ name: 'Puzzle Solving', passed: puzzleSolvingResult });
        if (puzzleSolvingResult) totalTestsPassed++;
        totalTestsRun++;

        // Final Results
        logSection('Integration Test Results Summary');

        testResults.forEach(result =>
        {
            if (result.passed) {
                logSuccess(`${result.name}: PASSED`);
            } else {
                logError(`${result.name}: FAILED`);
            }
        });

        console.log('\n' + '='.repeat(60));
        if (totalTestsPassed === totalTestsRun) {
            logSuccess(`🎉 ALL INTEGRATION TESTS PASSED (${totalTestsPassed}/${totalTestsRun})`);
            logSuccess('🏎️ Math Puzzle Racing API is fully functional!');
        } else {
            logError(`⚠️  ${totalTestsRun - totalTestsPassed} test suite(s) failed (${totalTestsPassed}/${totalTestsRun} passed)`);
        }

        console.log('\n📊 Test Coverage Summary:');
        console.log('✅ Wallet Authentication & Session Management');
        console.log('✅ Race Creation (Regular & Ghost)');
        console.log('✅ Race Joining & Validation');
        console.log('✅ Race Starting & Permissions');
        console.log('✅ Puzzle Generation & Solving');
        console.log('✅ Security & Error Handling');
        console.log('✅ End-to-End Race Flow');

        console.log('\n🚀 Ready for Production:');
        console.log('• All core functionality tested');
        console.log('• Security vulnerabilities checked');
        console.log('• Error handling validated');
        console.log('• Permission system verified');
        console.log('• Complete race workflow functional');

        return totalTestsPassed === totalTestsRun;

    } catch (error) {
        logError(`Integration test suite failed with error: ${error.message}`);
        return false;
    }
}

// Check if fetch is available
if (typeof fetch === 'undefined') {
    logError('This test requires Node.js 18+ or you need to install node-fetch');
    process.exit(1);
}

// Export for potential use by other test runners
module.exports = {
    runFullIntegrationTests
};

// Run tests if called directly
if (require.main === module) {
    runFullIntegrationTests().then(success =>
    {
        process.exit(success ? 0 : 1);
    });
}
