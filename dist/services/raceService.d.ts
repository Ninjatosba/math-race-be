import { Race, Puzzle, RaceState } from '../types';
export declare class RaceService {
    private races;
    private readonly RACE_LENGTH;
    private readonly BASE_SPEED;
    private readonly RACE_TIMEOUT;
    /**
     * Create a new race
     */
    createRace(creatorAddress: string, isGhostRace?: boolean): Race;
    /**
     * Join an existing race
     */
    joinRace(raceId: string, userAddress: string): {
        success: boolean;
        error?: string;
        race?: Race;
    };
    /**
     * Start a race
     */
    startRace(raceId: string): {
        success: boolean;
        error?: string;
        puzzle?: Puzzle;
    };
    /**
     * Solve current puzzle
     */
    solvePuzzle(raceId: string, userAddress: string, factors: [number, number]): {
        success: boolean;
        error?: string;
        newPuzzle?: Puzzle;
        raceFinished?: boolean;
        winner?: string;
    };
    /**
     * Get race state
     */
    getRaceState(raceId: string): RaceState | null;
    /**
     * Get race by ID
     */
    getRace(raceId: string): Race | null;
    /**
     * Update race positions based on time elapsed and speeds
     */
    private updateRacePositions;
    /**
     * Finish race with winner
     */
    private finishRace;
    /**
     * Finish race by timeout
     */
    private finishRaceByTimeout;
    /**
     * Calculate time remaining in race
     */
    private calculateTimeRemaining;
    /**
     * Clean up finished races (optional - for memory management)
     */
    cleanupFinishedRaces(): void;
}
export declare const raceService: RaceService;
