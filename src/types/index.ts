import { Request } from 'express';

export interface User {
    address: string;
    sessionToken: string;
    loginTime: Date;
}

export interface Puzzle {
    id: string;
    challenge: string; // The large number to factorize (as string to handle big numbers)
    solution: number[]; // Array of two prime factors [p1, p2]
    difficulty: number;
    difficultyLevel: 'easy' | 'medium' | 'hard';
    expectedTime: number; // Expected solve time in seconds
    generatedAt: Date;
}

export interface Car {
    address: string;
    position: number;
    speed: number;
    baseSpeed: number;
    puzzlesSolved: number;
    // New properties for movement engine
    boostEndTime?: number; // Timestamp when current boost expires
    maxBoostSpeed?: number; // Maximum speed reached during current boost (for decay calculation)
    finishTime?: Date; // Exact time when participant finished race
}

// Alias for backward compatibility and clearer naming in movement service
export type Participant = Car;

export interface Race {
    id: string;
    creatorAddress: string;
    participants: Car[];
    status: 'waiting' | 'started' | 'finished';
    currentPuzzle: Puzzle | null;
    raceLength: number;
    startTime: Date | null;
    endTime: Date | null;
    winner: string | null;
    isGhostRace: boolean;
    ghostTime: number | null; // total time for ghost completion
}

export interface LoginRequest {
    address: string;
    signature: string;
    nonce: string;
}

export interface CreateRaceRequest {
    isGhostRace?: boolean;
}

export interface JoinRaceRequest {
    raceId: string;
}

export interface StartRaceRequest {
    raceId: string;
}

export interface SolvePuzzleRequest {
    raceId: string;
    factors: [number, number]; // Two prime factors that multiply to the challenge number
}

export interface RaceState {
    race: Race;
    timeRemaining: number | null;
    isFinished: boolean;
    positions: { [address: string]: number };
    // Extended properties for real-time movement
    participants?: Array<{
        address: string;
        position: number;
        speed: number;
        puzzlesSolved: number;
        isFinished: boolean;
    }>;
    isLive?: boolean;
    lastUpdate?: string;
}

export interface AuthenticatedRequest extends Request {
    user?: User;
}
