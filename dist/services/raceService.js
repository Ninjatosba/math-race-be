"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.raceService = exports.RaceService = void 0;
const uuid_1 = require("uuid");
const puzzleService_1 = require("./puzzleService");
const logger_1 = __importDefault(require("../config/logger"));
class RaceService {
    constructor() {
        this.races = new Map();
        this.RACE_LENGTH = 100;
        this.BASE_SPEED = 1; // units per second
        this.RACE_TIMEOUT = 300; // 5 minutes max race time
    }
    /**
     * Create a new race
     */
    createRace(creatorAddress, isGhostRace = false) {
        const race = {
            id: (0, uuid_1.v4)(),
            creatorAddress: creatorAddress.toLowerCase(),
            participants: [],
            status: 'waiting',
            currentPuzzle: null,
            raceLength: this.RACE_LENGTH,
            startTime: null,
            endTime: null,
            winner: null,
            isGhostRace,
            ghostTime: null
        };
        // Add creator as first participant
        const creatorCar = {
            address: creatorAddress.toLowerCase(),
            position: 0,
            speed: this.BASE_SPEED,
            baseSpeed: this.BASE_SPEED,
            puzzlesSolved: 0
        };
        race.participants.push(creatorCar);
        this.races.set(race.id, race);
        logger_1.default.info('Race created', {
            raceId: race.id,
            creator: creatorAddress,
            isGhostRace
        });
        return race;
    }
    /**
     * Join an existing race
     */
    joinRace(raceId, userAddress) {
        const race = this.races.get(raceId);
        if (!race) {
            return { success: false, error: 'Race not found' };
        }
        if (race.status !== 'waiting') {
            return { success: false, error: 'Race already started or finished' };
        }
        // Check if user already in race
        const existingParticipant = race.participants.find(p => p.address === userAddress.toLowerCase());
        if (existingParticipant) {
            return { success: false, error: 'Already joined this race' };
        }
        // For ghost races, only allow one participant at a time
        if (race.isGhostRace && race.participants.length >= 1 && race.ghostTime === null) {
            return { success: false, error: 'Ghost race already in progress' };
        }
        // Add participant
        const newCar = {
            address: userAddress.toLowerCase(),
            position: 0,
            speed: this.BASE_SPEED,
            baseSpeed: this.BASE_SPEED,
            puzzlesSolved: 0
        };
        race.participants.push(newCar);
        logger_1.default.info('User joined race', {
            raceId,
            userAddress: userAddress.toLowerCase(),
            participantCount: race.participants.length
        });
        return { success: true, race };
    }
    /**
     * Start a race
     */
    startRace(raceId) {
        const race = this.races.get(raceId);
        if (!race) {
            return { success: false, error: 'Race not found' };
        }
        if (race.status !== 'waiting') {
            return { success: false, error: 'Race already started or finished' };
        }
        if (!race.isGhostRace && race.participants.length < 2) {
            return { success: false, error: 'Need at least 2 participants for regular race' };
        }
        race.status = 'started';
        race.startTime = new Date();
        race.currentPuzzle = puzzleService_1.puzzleService.generatePuzzle(1);
        // Start race timeout
        setTimeout(() => {
            this.finishRaceByTimeout(raceId);
        }, this.RACE_TIMEOUT * 1000);
        logger_1.default.info('Race started', {
            raceId,
            participantCount: race.participants.length,
            firstPuzzle: race.currentPuzzle?.challenge
        });
        return { success: true, puzzle: race.currentPuzzle };
    }
    /**
     * Solve current puzzle
     */
    solvePuzzle(raceId, userAddress, factors) {
        const race = this.races.get(raceId);
        if (!race) {
            return { success: false, error: 'Race not found' };
        }
        if (race.status !== 'started') {
            return { success: false, error: 'Race not started or already finished' };
        }
        if (!race.currentPuzzle) {
            return { success: false, error: 'No current puzzle' };
        }
        const participant = race.participants.find(p => p.address === userAddress.toLowerCase());
        if (!participant) {
            return { success: false, error: 'User not in this race' };
        }
        // Validate prime factorization solution
        const isCorrect = puzzleService_1.puzzleService.validateSolution(race.currentPuzzle, factors);
        if (!isCorrect) {
            return { success: false, error: 'Incorrect factorization. Both numbers must be prime and multiply to the challenge number.' };
        }
        // Update participant progress
        const speedBoost = puzzleService_1.puzzleService.calculateSpeedBoost(race.currentPuzzle, 10); // Assume 10 seconds for now
        participant.speed += speedBoost;
        participant.puzzlesSolved++;
        // Update position based on new speed
        this.updateRacePositions(race);
        // Check if race finished
        const finishedParticipant = race.participants.find(p => p.position >= race.raceLength);
        if (finishedParticipant) {
            return this.finishRace(race, finishedParticipant.address);
        }
        // Generate new puzzle
        const newDifficulty = Math.min(participant.puzzlesSolved + 1, 10);
        race.currentPuzzle = puzzleService_1.puzzleService.generatePuzzle(newDifficulty);
        logger_1.default.info('Puzzle solved', {
            raceId,
            userAddress: userAddress.toLowerCase(),
            newSpeed: participant.speed,
            position: participant.position,
            newPuzzle: race.currentPuzzle.challenge
        });
        return {
            success: true,
            newPuzzle: race.currentPuzzle
        };
    }
    /**
     * Get race state
     */
    getRaceState(raceId) {
        const race = this.races.get(raceId);
        if (!race) {
            return null;
        }
        // Update positions before returning state
        if (race.status === 'started') {
            this.updateRacePositions(race);
        }
        const timeRemaining = this.calculateTimeRemaining(race);
        const positions = {};
        race.participants.forEach(participant => {
            positions[participant.address] = participant.position;
        });
        return {
            race,
            timeRemaining,
            isFinished: race.status === 'finished',
            positions
        };
    }
    /**
     * Get race by ID
     */
    getRace(raceId) {
        return this.races.get(raceId) || null;
    }
    /**
     * Update race positions based on time elapsed and speeds
     */
    updateRacePositions(race) {
        if (!race.startTime || race.status !== 'started') {
            return;
        }
        const currentTime = new Date();
        const elapsedSeconds = (currentTime.getTime() - race.startTime.getTime()) / 1000;
        race.participants.forEach(participant => {
            // Calculate position based on average speed over time
            const distanceTraveled = participant.speed * elapsedSeconds;
            participant.position = Math.min(distanceTraveled, race.raceLength);
        });
    }
    /**
     * Finish race with winner
     */
    finishRace(race, winnerAddress) {
        race.status = 'finished';
        race.endTime = new Date();
        race.winner = winnerAddress;
        // For ghost races, store the completion time
        if (race.isGhostRace && race.startTime) {
            race.ghostTime = (race.endTime.getTime() - race.startTime.getTime()) / 1000;
        }
        logger_1.default.info('Race finished', {
            raceId: race.id,
            winner: winnerAddress,
            totalTime: race.ghostTime,
            isGhostRace: race.isGhostRace
        });
        return {
            success: true,
            raceFinished: true,
            winner: winnerAddress
        };
    }
    /**
     * Finish race by timeout
     */
    finishRaceByTimeout(raceId) {
        const race = this.races.get(raceId);
        if (!race || race.status !== 'started') {
            return;
        }
        this.updateRacePositions(race);
        // Find participant closest to finish
        const leader = race.participants.reduce((prev, current) => prev.position > current.position ? prev : current);
        this.finishRace(race, leader.address);
        logger_1.default.info('Race finished by timeout', {
            raceId,
            winner: leader.address,
            finalPosition: leader.position
        });
    }
    /**
     * Calculate time remaining in race
     */
    calculateTimeRemaining(race) {
        if (!race.startTime || race.status !== 'started') {
            return null;
        }
        const currentTime = new Date();
        const elapsedSeconds = (currentTime.getTime() - race.startTime.getTime()) / 1000;
        const remaining = this.RACE_TIMEOUT - elapsedSeconds;
        return Math.max(0, Math.floor(remaining));
    }
    /**
     * Clean up finished races (optional - for memory management)
     */
    cleanupFinishedRaces() {
        const cutoffTime = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours ago
        for (const [raceId, race] of this.races.entries()) {
            if (race.status === 'finished' && race.endTime && race.endTime < cutoffTime) {
                this.races.delete(raceId);
                logger_1.default.info('Cleaned up old race', { raceId });
            }
        }
    }
}
exports.RaceService = RaceService;
exports.raceService = new RaceService();
//# sourceMappingURL=raceService.js.map