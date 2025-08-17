import { Puzzle } from '../types';
export declare class PuzzleService {
    private difficultyLevels;
    /**
     * Generate a new puzzle based on difficulty
     */
    generatePuzzle(difficulty?: number): Puzzle;
    /**
     * Validate puzzle solution
     */
    validateSolution(puzzle: Puzzle, userAnswer: number): boolean;
    /**
     * Calculate speed boost based on puzzle difficulty and solve time
     */
    calculateSpeedBoost(puzzle: Puzzle, solveTimeSeconds: number): number;
    /**
     * Generate a sequence of puzzles for a race
     */
    generatePuzzleSequence(count: number): Puzzle[];
}
export declare const puzzleService: PuzzleService;
