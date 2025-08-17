import { Request } from 'express';

export interface User {
    address: string;
    sessionToken: string;
    loginTime: Date;
}

export interface Puzzle {
    id: string;
    question: string;
    answer: number;
    difficulty: number;
    timeLimit: number; // in seconds
}

export interface Car {
    address: string;
    position: number;
    speed: number;
    baseSpeed: number;
    puzzlesSolved: number;
}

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
    answer: number;
}

export interface RaceState {
    race: Race;
    timeRemaining: number | null;
    isFinished: boolean;
    positions: { [address: string]: number };
}

export interface AuthenticatedRequest extends Request {
    user?: User;
}
