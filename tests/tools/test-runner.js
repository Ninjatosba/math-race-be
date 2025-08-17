#!/usr/bin/env node

/**
 * Test Runner - Orchestrates all test suites
 * 
 * Provides different test execution modes and options
 */

const { runFullIntegrationTests } = require('../integration/full-race-flow.test.js');
const { runAuthTests } = require('../auth/wallet-authentication.test.js');
const { runSessionTests } = require('../auth/session-management.test.js');
const { runRaceCreationTests } = require('../race/create-race.test.js');
const { runRaceJoiningTests } = require('../race/join-race.test.js');
const { runRaceStartingTests } = require('../race/start-race.test.js');
const { runPuzzleSolvingTests } = require('../puzzle/puzzle-solving.test.js');

console.log('🧪 Math Puzzle Racing API - Test Runner');
console.log('=======================================');

// Colors for output
const colors = {
    red: '\x1b[31m',
    green: '\x1b[32m',
    blue: '\x1b[34m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
    magenta: '\x1b[35m',
    reset: '\x1b[0m'
};

function log(message, color = 'reset')
{
    console.log(`${colors[color]}${message}${colors.reset}`);
}

function showUsage()
{
    log('\n📖 Usage:', 'cyan');
    log('node test-runner.js [option]', 'yellow');
    log('\nOptions:', 'cyan');
    log('  --all              Run all tests (integration flow)', 'yellow');
    log('  --auth             Run authentication tests only', 'yellow');
    log('  --session          Run session management tests only', 'yellow');
    log('  --race             Run all race-related tests', 'yellow');
    log('  --race-create      Run race creation tests only', 'yellow');
    log('  --race-join        Run race joining tests only', 'yellow');
    log('  --race-start       Run race starting tests only', 'yellow');
    log('  --puzzle           Run puzzle solving tests only', 'yellow');
    log('  --quick            Run a quick subset of critical tests', 'yellow');
    log('  --help             Show this help message', 'yellow');
    log('\nExamples:', 'cyan');
    log('  node test-runner.js --all', 'magenta');
    log('  node test-runner.js --auth', 'magenta');
    log('  node test-runner.js --race', 'magenta');
}

async function runQuickTests()
{
    log('\n⚡ Running Quick Test Suite (Critical Tests Only)', 'cyan');
    log('='.repeat(50), 'cyan');

    const results = [];

    // Quick auth test
    log('\n🔐 Quick Authentication Test...', 'yellow');
    const authResult = await runAuthTests();
    results.push({ name: 'Authentication', passed: authResult });

    // Quick race creation test
    log('\n🏁 Quick Race Creation Test...', 'yellow');
    const raceResult = await runRaceCreationTests();
    results.push({ name: 'Race Creation', passed: raceResult });

    // Quick puzzle test
    log('\n🧩 Quick Puzzle Test...', 'yellow');
    const puzzleResult = await runPuzzleSolvingTests();
    results.push({ name: 'Puzzle Solving', passed: puzzleResult });

    // Summary
    const passed = results.filter(r => r.passed).length;
    const total = results.length;

    log('\n⚡ Quick Test Results:', 'cyan');
    if (passed === total) {
        log(`✅ All quick tests passed (${passed}/${total})`, 'green');
        log('🚀 Core functionality is working!', 'green');
    } else {
        log(`❌ ${total - passed} quick test(s) failed (${passed}/${total})`, 'red');
    }

    return passed === total;
}

async function runRaceTests()
{
    log('\n🏁 Running All Race Tests', 'cyan');
    log('='.repeat(30), 'cyan');

    const results = [];

    // Race creation
    log('\n🏁 Race Creation Tests...', 'yellow');
    const createResult = await runRaceCreationTests();
    results.push({ name: 'Race Creation', passed: createResult });

    // Race joining
    log('\n🤝 Race Joining Tests...', 'yellow');
    const joinResult = await runRaceJoiningTests();
    results.push({ name: 'Race Joining', passed: joinResult });

    // Race starting
    log('\n🚀 Race Starting Tests...', 'yellow');
    const startResult = await runRaceStartingTests();
    results.push({ name: 'Race Starting', passed: startResult });

    // Summary
    const passed = results.filter(r => r.passed).length;
    const total = results.length;

    log('\n🏁 Race Test Results:', 'cyan');
    if (passed === total) {
        log(`✅ All race tests passed (${passed}/${total})`, 'green');
    } else {
        log(`❌ ${total - passed} race test(s) failed (${passed}/${total})`, 'red');
    }

    return passed === total;
}

async function main()
{
    const args = process.argv.slice(2);
    const option = args[0];

    // Check if fetch is available
    if (typeof fetch === 'undefined') {
        log('❌ This test requires Node.js 18+ or you need to install node-fetch', 'red');
        process.exit(1);
    }

    if (!option || option === '--help') {
        showUsage();
        return;
    }

    let result = false;

    try {
        switch (option) {
            case '--all':
                log('\n🎯 Running Full Integration Test Suite', 'cyan');
                result = await runFullIntegrationTests();
                break;

            case '--auth':
                log('\n🔐 Running Authentication Tests', 'cyan');
                result = await runAuthTests();
                break;

            case '--session':
                log('\n🎫 Running Session Management Tests', 'cyan');
                result = await runSessionTests();
                break;

            case '--race':
                result = await runRaceTests();
                break;

            case '--race-create':
                log('\n🏁 Running Race Creation Tests', 'cyan');
                result = await runRaceCreationTests();
                break;

            case '--race-join':
                log('\n🤝 Running Race Joining Tests', 'cyan');
                result = await runRaceJoiningTests();
                break;

            case '--race-start':
                log('\n🚀 Running Race Starting Tests', 'cyan');
                result = await runRaceStartingTests();
                break;

            case '--puzzle':
                log('\n🧩 Running Puzzle Solving Tests', 'cyan');
                result = await runPuzzleSolvingTests();
                break;

            case '--quick':
                result = await runQuickTests();
                break;

            default:
                log(`❌ Unknown option: ${option}`, 'red');
                showUsage();
                process.exit(1);
        }

        // Final result
        if (result) {
            log('\n🎉 Test execution completed successfully!', 'green');
            process.exit(0);
        } else {
            log('\n💥 Test execution failed!', 'red');
            process.exit(1);
        }

    } catch (error) {
        log(`💥 Test runner failed: ${error.message}`, 'red');
        process.exit(1);
    }
}

// Export test functions for potential external use
module.exports = {
    runQuickTests,
    runRaceTests
};

// Run if called directly
if (require.main === module) {
    main();
}
