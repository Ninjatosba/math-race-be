#!/usr/bin/env node

/**
 * Math Puzzle Racing API - Main Functionality Test Suite
 * 
 * This script demonstrates the core racing game functionality:
 * - Race creation and management
 * - Puzzle solving simulation
 * - Real-time race monitoring
 * - Ghost racing mode
 * 
 * For comprehensive authentication testing, run: node test-auth-comprehensive.js
 */

const { ethers } = require('ethers');

const API_BASE = 'http://localhost:3000/api';

// Test wallet (you can replace with your own)
const PRIVATE_KEY = '0x0123456789012345678901234567890123456789012345678901234567890123';
const wallet = new ethers.Wallet(PRIVATE_KEY);
const TEST_ADDRESS = wallet.address;

console.log('🧪 Math Puzzle Racing API Test Suite');
console.log('=====================================');
console.log(`Test Wallet Address: ${TEST_ADDRESS}`);
console.log('');

let authToken = null;
let currentRaceId = null;

// Utility function to make HTTP requests
async function apiRequest(endpoint, options = {})
{
    const url = `${API_BASE}${endpoint}`;
    const defaultHeaders = {
        'Content-Type': 'application/json',
        ...(authToken && { 'Authorization': `Bearer ${authToken}` })
    };

    const response = await fetch(url, {
        ...options,
        headers: {
            ...defaultHeaders,
            ...options.headers
        }
    });

    const data = await response.json();

    console.log(`${options.method || 'GET'} ${endpoint}`);
    console.log(`Status: ${response.status}`);
    console.log(`Response:`, JSON.stringify(data, null, 2));
    console.log('---');

    return { response, data };
}

// Test 1: Basic API Info
async function testApiInfo()
{
    console.log('📋 Test 1: API Information');
    await apiRequest('/');
}

// Test 2: Quick Authentication (for testing other features)
async function quickAuth()
{
    console.log('🔐 Test 2: Quick Authentication (for other tests)');

    // Generate a nonce
    const nonce = Math.random().toString(36).substring(2, 15);

    // Sign the nonce
    const signature = await wallet.signMessage(nonce);

    // Send login request
    const { data } = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
            address: TEST_ADDRESS,
            signature: signature,
            nonce: nonce
        })
    });

    if (data.success) {
        authToken = data.token;
        console.log('✅ Quick auth successful for testing other features');
        console.log('ℹ️  For comprehensive auth testing, run: node test-auth-comprehensive.js');
    } else {
        console.log('❌ Authentication failed:', data.error);
        process.exit(1);
    }
}

// Test 4: Create Race
async function testCreateRace()
{
    console.log('🏁 Test 4: Create Race');

    const { data } = await apiRequest('/race/createRace', {
        method: 'POST',
        body: JSON.stringify({
            isGhostRace: false
        })
    });

    if (data.success) {
        currentRaceId = data.race.id;
        console.log('✅ Race created successfully!');
        console.log(`Race ID: ${currentRaceId}`);
    } else {
        console.log('❌ Race creation failed:', data.error);
    }
}

// Test 5: Race State
async function testRaceState()
{
    console.log('📊 Test 5: Race State');

    if (!currentRaceId) {
        console.log('❌ No race ID available');
        return;
    }

    await apiRequest(`/raceState/raceState/${currentRaceId}`);
}

// Test 6: Start Race (will fail since we need 2 players)
async function testStartRace()
{
    console.log('🚀 Test 6: Start Race');

    if (!currentRaceId) {
        console.log('❌ No race ID available');
        return;
    }

    const { data } = await apiRequest('/race/startRace', {
        method: 'POST',
        body: JSON.stringify({
            raceId: currentRaceId
        })
    });

    // This should fail because we need 2 players
    if (!data.success) {
        console.log('ℹ️ Expected failure - need 2 players to start race');
    }
}

// Test 7: Create Ghost Race (solo mode)
async function testGhostRace()
{
    console.log('👻 Test 7: Ghost Race');

    const { data } = await apiRequest('/race/createRace', {
        method: 'POST',
        body: JSON.stringify({
            isGhostRace: true
        })
    });

    if (data.success) {
        const ghostRaceId = data.race.id;
        console.log('✅ Ghost race created!');
        console.log(`Ghost Race ID: ${ghostRaceId}`);

        // Start the ghost race
        const startResult = await apiRequest('/race/startRace', {
            method: 'POST',
            body: JSON.stringify({
                raceId: ghostRaceId
            })
        });

        if (startResult.data.success) {
            console.log('✅ Ghost race started!');
            console.log('First puzzle:', startResult.data.puzzle);

            // Try to solve the puzzle
            await testSolvePuzzle(ghostRaceId, startResult.data.puzzle);
        }
    }
}

// Test 8: Solve Puzzle
async function testSolvePuzzle(raceId, puzzle)
{
    console.log('🧩 Test 8: Solve Puzzle');

    if (!puzzle) {
        console.log('❌ No puzzle provided');
        return;
    }

    // Parse the puzzle to calculate the answer
    const question = puzzle.question;
    console.log(`Puzzle: ${question}`);

    let answer;
    if (question.includes('+')) {
        const [a, b] = question.split('+').map(n => parseInt(n.trim()));
        answer = a + b;
    } else if (question.includes('-')) {
        const [a, b] = question.split('-').map(n => parseInt(n.trim()));
        answer = a - b;
    } else if (question.includes('×')) {
        const [a, b] = question.split('×').map(n => parseInt(n.trim()));
        answer = a * b;
    }

    console.log(`Calculated answer: ${answer}`);

    const { data } = await apiRequest('/puzzle/solvePuzzle', {
        method: 'POST',
        body: JSON.stringify({
            raceId: raceId,
            answer: answer
        })
    });

    if (data.success) {
        console.log('✅ Puzzle solved correctly!');
        if (data.nextPuzzle) {
            console.log('Next puzzle:', data.nextPuzzle.question);
        }
        if (data.raceFinished) {
            console.log('🏆 Race finished! Winner:', data.winner);
        }
    } else {
        console.log('❌ Puzzle solution failed:', data.error);
    }
}

// Test 9: Get Current Puzzle
async function testGetPuzzle(raceId)
{
    console.log('🔍 Test 9: Get Current Puzzle');

    await apiRequest(`/puzzle/puzzle/${raceId}`);
}

// Test 10: Leaderboard
async function testLeaderboard()
{
    console.log('🏆 Test 10: Leaderboard');

    if (!currentRaceId) {
        console.log('❌ No race ID available');
        return;
    }

    await apiRequest(`/raceState/leaderboard/${currentRaceId}`);
}

// Test 11: Health Check
async function testHealth()
{
    console.log('💚 Test 11: Health Check');
    await apiRequest('/health');
}

// Test 12: Invalid Authentication
async function testInvalidAuth()
{
    console.log('🚫 Test 12: Invalid Authentication');

    // Temporarily clear token
    const originalToken = authToken;
    authToken = 'invalid-token';

    await apiRequest('/race/createRace', {
        method: 'POST',
        body: JSON.stringify({
            isGhostRace: false
        })
    });

    // Restore token
    authToken = originalToken;
}

// Main test runner
async function runTests()
{
    try {
        await testApiInfo();
        await quickAuth();
        await testCreateRace();
        await testRaceState();
        await testStartRace();
        await testGhostRace();
        await testLeaderboard();
        await testHealth();
        await testInvalidAuth();

        console.log('🎉 All tests completed!');
        console.log('');
        console.log('💡 Available test suites:');
        console.log('• node test-api.js - Main functionality tests');
        console.log('• node test-auth-comprehensive.js - Comprehensive auth security tests');
        console.log('• ./test-curl.sh - Command line tests');
        console.log('• open test-frontend-demo.html - Interactive browser demo');

    } catch (error) {
        console.error('❌ Test failed:', error);
    }
}

// Check if fetch is available (Node.js 18+)
if (typeof fetch === 'undefined') {
    console.log('❌ This test requires Node.js 18+ or you need to install node-fetch');
    console.log('Run: npm install node-fetch');
    process.exit(1);
}

// Run the tests
runTests();
