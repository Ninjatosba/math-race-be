import { Puzzle } from '../types';
export declare class PuzzleService {
    /**
     * Generate a new prime factorization puzzle based on difficulty
     */
    generatePuzzle(difficulty?: number): Puzzle;
    /**
     * Validate prime factorization solution
     * Accepts any valid pair of prime factors that multiply to the challenge number
     */
    validateSolution(puzzle: Puzzle, userFactors: [number, number]): boolean;
    /**
     * Basic primality test for validation
     */
    private isPrime;
    /**
     * Calculate speed boost based on computational difficulty and solve time
     * Rewards faster solving of harder factorization puzzles
     */
    calculateSpeedBoost(puzzle: Puzzle, solveTimeSeconds: number): number;
    /**
     * Generate a sequence of progressively harder puzzles for a race
     */
    generatePuzzleSequence(count: number): Puzzle[];
}
export declare const puzzleService: PuzzleService;
