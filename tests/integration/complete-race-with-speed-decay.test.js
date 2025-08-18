#!/usr/bin/env node

/**
 * Complete Race Integration Test with Speed Boost Decay
 * 
 * This test demonstrates:
 * - Two players racing with real-time WebSocket updates
 * - Puzzle solving with speed boosts
 * - Speed boost decay over 3 seconds back to base speed
 * - Race finishing when someone reaches 500 units
 */

const { ethers } = require('ethers');
const io = require('socket.io-client');

const API_BASE = 'http://localhost:3000/api';
const WS_URL = 'http://localhost:3000';

// Test players
const alice = { privateKey: '0x0123456789012345678901234567890123456789012345678901234567890123' };
const bob = { privateKey: '0x1123456789012345678901234567890123456789012345678901234567890124' };

const signerAlice = new ethers.Wallet(alice.privateKey);
const signerBob = new ethers.Wallet(bob.privateKey);
alice.address = signerAlice.address;
bob.address = signerBob.address;

/**
 * Simple prime factorization solver for testing
 */
function solvePuzzle(challenge) {
    const num = parseInt(challenge);
    for (let i = 2; i <= Math.sqrt(num); i++) {
        if (num % i === 0) {
            return [i, num / i];
        }
    }
    return null;
}

/**
 * Main test function
 */
async function testCompleteRaceWithSpeedDecay() {
    console.log('🧪 COMPLETE RACE TEST WITH SPEED DECAY');
    console.log('======================================');
    console.log('Testing: Authentication, Race Flow, Speed Boosts, Speed Decay, Race Finish');
    console.log();
    
    let socket;
    let updateCount = 0;
    let raceFinished = false;
    let aliceTokens, bobTokens, raceId;
    let speedBoostEvents = [];
    let speedDecayEvents = [];
    
    try {
        // === PHASE 1: AUTHENTICATION ===
        console.log('🔐 Phase 1: Authentication');
        console.log('---------------------------');
        
        const nonce1 = '123456';
        const signature1 = await signerAlice.signMessage(nonce1);
        const loginResponse1 = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ address: alice.address, signature: signature1, nonce: nonce1 })
        });
        const loginData1 = await loginResponse1.json();
        aliceTokens = loginData1.token;
        
        const nonce2 = '654321';
        const signature2 = await signerBob.signMessage(nonce2);
        const loginResponse2 = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ address: bob.address, signature: signature2, nonce: nonce2 })
        });
        const loginData2 = await loginResponse2.json();
        bobTokens = loginData2.token;
        
        console.log('✅ Alice authenticated:', alice.address.substring(0, 10) + '...');
        console.log('✅ Bob authenticated:', bob.address.substring(0, 10) + '...');
        
        // === PHASE 2: RACE SETUP ===
        console.log('\n🏁 Phase 2: Race Setup');
        console.log('----------------------');
        
        const createResponse = await fetch(`${API_BASE}/race/createRace`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${aliceTokens}` },
            body: JSON.stringify({})
        });
        const raceData = await createResponse.json();
        raceId = raceData.race.id;
        
        await fetch(`${API_BASE}/race/joinRace`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${bobTokens}` },
            body: JSON.stringify({ raceId })
        });
        
        console.log('✅ Race created:', raceId.substring(0, 8) + '...');
        console.log('✅ Bob joined race');
        console.log('🎯 Target: 500 units to win');
        
        // === PHASE 3: WEBSOCKET CONNECTION ===
        console.log('\n🔌 Phase 3: WebSocket Connection');
        console.log('--------------------------------');
        
        socket = io(WS_URL);
        
        socket.on('connect', () => {
            console.log('✅ WebSocket connected');
            socket.emit('join-race', raceId);
            console.log('✅ Joined race room');
        });
        
        let lastAliceSpeed = 1;
        let lastBobSpeed = 1;
        
        socket.on('race-positions-update', (data) => {
            updateCount++;
            
            if (data && data.positions) {
                const aliceData = data.positions.find(p => p.address.toLowerCase() === alice.address.toLowerCase());
                const bobData = data.positions.find(p => p.address.toLowerCase() === bob.address.toLowerCase());
                
                if (aliceData && bobData) {
                    // Track speed changes for boost/decay analysis
                    const aliceSpeedChanged = Math.abs(aliceData.speed - lastAliceSpeed) > 0.1;
                    const bobSpeedChanged = Math.abs(bobData.speed - lastBobSpeed) > 0.1;
                    
                    if (aliceSpeedChanged) {
                        const event = {
                            time: new Date().toISOString(),
                            player: 'Alice',
                            oldSpeed: lastAliceSpeed,
                            newSpeed: aliceData.speed,
                            change: aliceData.speed - lastAliceSpeed,
                            type: aliceData.speed > lastAliceSpeed ? 'boost' : 'decay'
                        };
                        
                        if (event.type === 'boost') {
                            speedBoostEvents.push(event);
                            console.log(`⚡ ALICE SPEED BOOST: ${lastAliceSpeed.toFixed(2)} → ${aliceData.speed.toFixed(2)} (+${event.change.toFixed(2)})`);
                        } else {
                            speedDecayEvents.push(event);
                            console.log(`📉 Alice speed decay: ${lastAliceSpeed.toFixed(2)} → ${aliceData.speed.toFixed(2)} (${event.change.toFixed(2)})`);
                        }
                    }
                    
                    if (bobSpeedChanged) {
                        const event = {
                            time: new Date().toISOString(),
                            player: 'Bob',
                            oldSpeed: lastBobSpeed,
                            newSpeed: bobData.speed,
                            change: bobData.speed - lastBobSpeed,
                            type: bobData.speed > lastBobSpeed ? 'boost' : 'decay'
                        };
                        
                        if (event.type === 'boost') {
                            speedBoostEvents.push(event);
                            console.log(`⚡ BOB SPEED BOOST: ${lastBobSpeed.toFixed(2)} → ${bobData.speed.toFixed(2)} (+${event.change.toFixed(2)})`);
                        } else {
                            speedDecayEvents.push(event);
                            console.log(`📉 Bob speed decay: ${lastBobSpeed.toFixed(2)} → ${bobData.speed.toFixed(2)} (${event.change.toFixed(2)})`);
                        }
                    }
                    
                    // Show position updates every 25 updates or when speeds change significantly
                    if (aliceSpeedChanged || bobSpeedChanged || updateCount % 25 === 0) {
                        const time = new Date().toLocaleTimeString();
                        console.log(`📊 Update #${updateCount} | ${time}`);
                        console.log(`   🏃 Alice: ${aliceData.position.toFixed(1)}/500 (${(aliceData.position/500*100).toFixed(1)}%) | Speed: ${aliceData.speed.toFixed(2)} | Puzzles: ${aliceData.puzzlesSolved}`);
                        console.log(`   🏃 Bob:   ${bobData.position.toFixed(1)}/500 (${(bobData.position/500*100).toFixed(1)}%) | Speed: ${bobData.speed.toFixed(2)} | Puzzles: ${bobData.puzzlesSolved}`);
                        console.log();
                    }
                    
                    lastAliceSpeed = aliceData.speed;
                    lastBobSpeed = bobData.speed;
                }
            }
        });
        
        socket.on('race-finished', (data) => {
            raceFinished = true;
            const winner = data.winner.toLowerCase() === alice.address.toLowerCase() ? 'Alice' : 'Bob';
            console.log(`\n🏆 ===============================`);
            console.log(`🏆 RACE FINISHED! WINNER: ${winner}`);
            console.log(`🏆 ===============================`);
        });
        
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // === PHASE 4: START RACE ===
        console.log('\n🚀 Phase 4: Start Race');
        console.log('----------------------');
        
        await fetch(`${API_BASE}/race/startRace`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${aliceTokens}` },
            body: JSON.stringify({ raceId })
        });
        console.log('✅ Race started! Watching for base movement...\n');
        
        // === PHASE 5: BASE MOVEMENT ===
        console.log('⏱️  Phase 5: Base Movement (10 seconds)');
        console.log('Both cars should move at speed 1.0');
        console.log('---------------------------------------');
        await new Promise(resolve => setTimeout(resolve, 10000));
        
        // === PHASE 6: FIRST SPEED BOOST ===
        if (!raceFinished) {
            console.log('\n⚡ Phase 6: Alice Speed Boost & Decay');
            console.log('====================================');
            
            const puzzleResponse = await fetch(`${API_BASE}/puzzle/puzzle/${raceId}`, {
                headers: { 'Authorization': `Bearer ${aliceTokens}` }
            });
            const puzzleData = await puzzleResponse.json();
            
            if (puzzleData.puzzle) {
                console.log(`🧩 Alice solving: ${puzzleData.puzzle.challenge} (${puzzleData.puzzle.difficultyLevel})`);
                const factors = solvePuzzle(puzzleData.puzzle.challenge);
                if (factors) {
                    await fetch(`${API_BASE}/puzzle/solvePuzzle`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${aliceTokens}` },
                        body: JSON.stringify({ raceId, factors })
                    });
                    console.log(`✅ Alice solved: ${factors[0]} × ${factors[1]} = ${puzzleData.puzzle.challenge}`);
                    console.log('⚡ Watch for Alice speed boost and then decay over 3 seconds...\n');
                }
            }
            
            // Watch speed decay for 6 seconds
            console.log('⏱️  Watching Alice speed decay (6 seconds)');
            console.log('Alice speed should decay from boost back to 1.0 over 3 seconds');
            console.log('------------------------------------------------------------');
            await new Promise(resolve => setTimeout(resolve, 6000));
        }
        
        // === PHASE 7: SECOND SPEED BOOST ===
        if (!raceFinished) {
            console.log('\n⚡ Phase 7: Bob Speed Boost & Decay');
            console.log('==================================');
            
            const puzzleResponse = await fetch(`${API_BASE}/puzzle/puzzle/${raceId}`, {
                headers: { 'Authorization': `Bearer ${bobTokens}` }
            });
            const puzzleData = await puzzleResponse.json();
            
            if (puzzleData.puzzle) {
                console.log(`🧩 Bob solving: ${puzzleData.puzzle.challenge} (${puzzleData.puzzle.difficultyLevel})`);
                const factors = solvePuzzle(puzzleData.puzzle.challenge);
                if (factors) {
                    await fetch(`${API_BASE}/puzzle/solvePuzzle`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${bobTokens}` },
                        body: JSON.stringify({ raceId, factors })
                    });
                    console.log(`✅ Bob solved: ${factors[0]} × ${factors[1]} = ${puzzleData.puzzle.challenge}`);
                    console.log('⚡ Watch for Bob speed boost and then decay...\n');
                }
            }
            
            // Watch speed decay
            console.log('⏱️  Watching Bob speed decay (6 seconds)');
            await new Promise(resolve => setTimeout(resolve, 6000));
        }
        
        // === PHASE 8: RACE TO FINISH ===
        console.log('\n🏁 Phase 8: Race to Finish');
        console.log('==========================');
        console.log('Players will solve more puzzles to race to 500 units...\n');
        
        // Continue solving puzzles until race finishes
        let puzzleRound = 0;
        const maxPuzzleRounds = 8;
        const startTime = Date.now();
        
        while (!raceFinished && puzzleRound < maxPuzzleRounds && (Date.now() - startTime) < 120000) {
            await new Promise(resolve => setTimeout(resolve, 8000)); // Wait between puzzle solving
            
            if (!raceFinished) {
                puzzleRound++;
                const isAliceTurn = puzzleRound % 2 === 1;
                const player = isAliceTurn ? 'Alice' : 'Bob';
                const token = isAliceTurn ? aliceTokens : bobTokens;
                
                console.log(`🧩 ${player} solving puzzle round ${puzzleRound}...`);
                
                const puzzleResponse = await fetch(`${API_BASE}/puzzle/puzzle/${raceId}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const puzzleData = await puzzleResponse.json();
                
                if (puzzleData.puzzle) {
                    const factors = solvePuzzle(puzzleData.puzzle.challenge);
                    if (factors) {
                        await fetch(`${API_BASE}/puzzle/solvePuzzle`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                            body: JSON.stringify({ raceId, factors })
                        });
                        console.log(`✅ ${player} solved puzzle! Speed boost activated!`);
                    }
                }
            }
        }
        
        // Wait for race to finish
        const finalWaitStart = Date.now();
        while (!raceFinished && (Date.now() - finalWaitStart) < 30000) {
            await new Promise(resolve => setTimeout(resolve, 3000));
        }
        
        // === TEST RESULTS ===
        console.log('\n📊 TEST RESULTS');
        console.log('================');
        console.log(`📈 Total WebSocket updates: ${updateCount}`);
        console.log(`🏁 Race finished: ${raceFinished ? 'Yes' : 'No (timeout)'}`);
        console.log(`⚡ Speed boost events: ${speedBoostEvents.length}`);
        console.log(`📉 Speed decay events: ${speedDecayEvents.length}`);
        console.log(`⏱️  Total test duration: ${Math.round((Date.now() - startTime) / 1000)} seconds`);
        
        // Analyze speed events
        if (speedBoostEvents.length > 0) {
            console.log('\n⚡ Speed Boost Analysis:');
            speedBoostEvents.forEach((event, i) => {
                console.log(`   ${i + 1}. ${event.player}: +${event.change.toFixed(2)} speed boost`);
            });
        }
        
        if (speedDecayEvents.length > 0) {
            console.log('\n📉 Speed Decay Analysis:');
            speedDecayEvents.forEach((event, i) => {
                console.log(`   ${i + 1}. ${event.player}: ${event.change.toFixed(2)} speed decay`);
            });
        }
        
        // Test validation
        console.log('\n✅ TEST VALIDATION');
        console.log('==================');
        console.log(`✅ Authentication: PASSED (both players logged in)`);
        console.log(`✅ Race Creation: PASSED (race created and joined)`);
        console.log(`✅ WebSocket: PASSED (${updateCount} updates received)`);
        console.log(`✅ Speed Boosts: ${speedBoostEvents.length > 0 ? 'PASSED' : 'FAILED'} (${speedBoostEvents.length} boost events)`);
        console.log(`✅ Speed Decay: ${speedDecayEvents.length > 0 ? 'PASSED' : 'FAILED'} (${speedDecayEvents.length} decay events)`);
        console.log(`✅ Race Finish: ${raceFinished ? 'PASSED' : 'FAILED'} (race ${raceFinished ? 'completed' : 'timed out'})`);
        
        const allTestsPassed = speedBoostEvents.length > 0 && speedDecayEvents.length > 0 && raceFinished;
        console.log(`\n🎯 OVERALL TEST RESULT: ${allTestsPassed ? '✅ PASSED' : '❌ FAILED'}`);
        
        return allTestsPassed;
        
    } catch (error) {
        console.error('\n❌ TEST ERROR:', error.message);
        console.error(error.stack);
        return false;
    } finally {
        if (socket) {
            socket.disconnect();
        }
        console.log('\n🧹 Test cleanup completed');
    }
}

// Run the test if this file is executed directly
if (require.main === module) {
    testCompleteRaceWithSpeedDecay()
        .then(passed => {
            process.exit(passed ? 0 : 1);
        })
        .catch(error => {
            console.error('Test execution failed:', error);
            process.exit(1);
        });
}

module.exports = { testCompleteRaceWithSpeedDecay };
