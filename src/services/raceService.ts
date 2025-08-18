import { v4 as uuidv4 } from 'uuid';
import { Race, Car, Puzzle, RaceState } from '../types';
import { puzzleService } from './puzzleService';
import { authService } from './authService';
import logger from '../config/logger';
import { movementJob } from './movementJob';

export class RaceService {
    private races = new Map<string, Race>();
    private raceTimeouts = new Map<string, NodeJS.Timeout>(); // Track timeouts for cleanup
    private readonly RACE_LENGTH = 100;
    private readonly BASE_SPEED = 1; // units per second
    private readonly RACE_TIMEOUT = 300; // 5 minutes max race time

    /**
     * Create a new race
     */
    createRace(creatorAddress: string, isGhostRace: boolean = false): Race {
        const race: Race = {
            id: uuidv4(),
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
        const creatorCar: Car = {
            address: creatorAddress.toLowerCase(),
            position: 0,
            speed: this.BASE_SPEED,
            baseSpeed: this.BASE_SPEED,
            puzzlesSolved: 0
        };

        race.participants.push(creatorCar);
        this.races.set(race.id, race);

        logger.info('Race created', {
            raceId: race.id,
            creator: creatorAddress,
            isGhostRace
        });

        return race;
    }

    /**
     * Join an existing race
     */
    joinRace(raceId: string, userAddress: string): { success: boolean; error?: string; race?: Race } {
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
        const newCar: Car = {
            address: userAddress.toLowerCase(),
            position: 0,
            speed: this.BASE_SPEED,
            baseSpeed: this.BASE_SPEED,
            puzzlesSolved: 0
        };

        race.participants.push(newCar);

        logger.info('User joined race', {
            raceId,
            userAddress: userAddress.toLowerCase(),
            participantCount: race.participants.length
        });

        return { success: true, race };
    }

    /**
     * Start a race
     */
    startRace(raceId: string): { success: boolean; error?: string; puzzle?: Puzzle } {
        const race = this.races.get(raceId);

        if (!race) {
            return { success: false, error: 'Race not found' };
        }

        if (race.status !== 'waiting') {
            logger.warn('Attempt to start race that is not waiting', { raceId, currentStatus: race.status });
            return { success: false, error: 'Race already started or finished' };
        }

        if (!race.isGhostRace && race.participants.length < 2) {
            return { success: false, error: 'Need at least 2 participants for regular race' };
        }

        race.status = 'started';
        race.startTime = new Date();
        race.currentPuzzle = puzzleService.generatePuzzle(1);

        // Start race timeout with proper error handling and cleanup tracking
        const timeoutId = setTimeout(() => {
            try {
                this.finishRaceByTimeout(raceId);
            } catch (error) {
                logger.error('Race timeout handler failed', { raceId, error });
            } finally {
                // Clean up timeout reference
                this.raceTimeouts.delete(raceId);
            }
        }, this.RACE_TIMEOUT * 1000);

        // Track timeout for cleanup
        this.raceTimeouts.set(raceId, timeoutId);

        logger.info('Race started', {
            raceId,
            participantCount: race.participants.length,
            firstPuzzle: race.currentPuzzle?.challenge
        });

        // Start movement job
        logger.info('Starting movement job for race', { raceId });
        movementJob.startRace(raceId);
        logger.info('Movement job started for race', { raceId });

        return { success: true, puzzle: race.currentPuzzle };
    }

    /**
     * Solve current puzzle
     */
    solvePuzzle(raceId: string, userAddress: string, factors: [number, number]): {
        success: boolean;
        error?: string;
        newPuzzle?: Puzzle;
        raceFinished?: boolean;
        winner?: string;
    } {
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
        const isCorrect = puzzleService.validateSolution(race.currentPuzzle, factors);

        if (!isCorrect) {
            return { success: false, error: 'Incorrect factorization. Both numbers must be prime and multiply to the challenge number.' };
        }

        // Update participant progress
        const speedBoost = puzzleService.calculateSpeedBoost(race.currentPuzzle, 10); // Assume 10 seconds for now
        const currentTime = Date.now();
        
        // Set up speed boost with decay
        participant.baseSpeed = participant.baseSpeed || 1; // Ensure base speed is set
        participant.speed += speedBoost;
        participant.maxBoostSpeed = participant.speed;
        participant.boostEndTime = currentTime + (3 * 1000); // 3 seconds boost duration
        participant.puzzlesSolved++;

        // Speed boost is already applied above by updating participant.speed
        // The movement job will handle position updates and race finishing

        // Generate new puzzle
        const newDifficulty = Math.min(participant.puzzlesSolved + 1, 10);
        race.currentPuzzle = puzzleService.generatePuzzle(newDifficulty);

        logger.info('Puzzle solved', {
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
    getRaceState(raceId: string): RaceState | null {
        const race = this.races.get(raceId);

        if (!race) {
            return null;
        }

        // Update positions before returning state
        if (race.status === 'started') {
            this.updateRacePositions(race);
        }

        const timeRemaining = this.calculateTimeRemaining(race);
        const positions: { [address: string]: number } = {};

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
    getRace(raceId: string): Race | null {
        return this.races.get(raceId) || null;
    }

    /**
     * Get all races with pagination support
     */
    getAllRaces(page: number = 1, limit: number = 50, userAddress?: string): {
        races: Race[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    } {
        let allRaces = Array.from(this.races.values());

        // Filter by user if specified
        if (userAddress) {
            allRaces = allRaces.filter(race =>
                race.creatorAddress === userAddress.toLowerCase() ||
                race.participants.some(p => p.address === userAddress.toLowerCase())
            );
        }

        // Sort by creation time (newest first) - using race ID as proxy since we don't store creation time
        allRaces.sort((a, b) => b.id.localeCompare(a.id));

        const total = allRaces.length;
        const totalPages = Math.ceil(total / limit);
        const offset = (page - 1) * limit;
        const paginatedRaces = allRaces.slice(offset, offset + limit);

        logger.info('Retrieved races with pagination', {
            total,
            page,
            limit,
            returned: paginatedRaces.length,
            userFilter: userAddress || 'none'
        });

        return {
            races: paginatedRaces,
            total,
            page,
            limit,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1
        };
    }

    /**
     * Update race positions based on time elapsed and speeds
     */
    private updateRacePositions(race: Race): void {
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
    private finishRace(race: Race, winnerAddress: string): {
        success: boolean;
        raceFinished: boolean;
        winner: string;
    } {
        race.status = 'finished';
        race.endTime = new Date();
        race.winner = winnerAddress;

        // Clear the race timeout since race finished early
        const timeoutId = this.raceTimeouts.get(race.id);
        if (timeoutId) {
            clearTimeout(timeoutId);
            this.raceTimeouts.delete(race.id);
        }

        // For ghost races, store the completion time
        if (race.isGhostRace && race.startTime) {
            race.ghostTime = (race.endTime.getTime() - race.startTime.getTime()) / 1000;
        }

        logger.info('Race finished', {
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
    private finishRaceByTimeout(raceId: string): void {
        const race = this.races.get(raceId);

        if (!race || race.status !== 'started') {
            return;
        }

        this.updateRacePositions(race);

        // Find participant closest to finish
        const leader = race.participants.reduce((prev, current) =>
            prev.position > current.position ? prev : current
        );

        this.finishRace(race, leader.address);

        logger.info('Race finished by timeout', {
            raceId,
            winner: leader.address,
            finalPosition: leader.position
        });
    }

    /**
     * Calculate time remaining in race
     */
    private calculateTimeRemaining(race: Race): number | null {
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
    cleanupFinishedRaces(): void {
        const cutoffTime = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours ago

        for (const [raceId, race] of this.races.entries()) {
            if (race.status === 'finished' && race.endTime && race.endTime < cutoffTime) {
                // Clear any remaining timeout
                const timeoutId = this.raceTimeouts.get(raceId);
                if (timeoutId) {
                    clearTimeout(timeoutId);
                    this.raceTimeouts.delete(raceId);
                }

                this.races.delete(raceId);
                logger.info('Cleaned up old race', { raceId });
            }
        }
    }
}

export const raceService = new RaceService();
