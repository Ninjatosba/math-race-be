"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.puzzleService = exports.PuzzleService = void 0;
const uuid_1 = require("uuid");
const logger_1 = __importDefault(require("../config/logger"));
class PuzzleService {
    constructor() {
        this.difficultyLevels = {
            easy: { range: [1, 50], timeLimit: 30 },
            medium: { range: [10, 200], timeLimit: 25 },
            hard: { range: [50, 500], timeLimit: 20 }
        };
    }
    /**
     * Generate a new puzzle based on difficulty
     */
    generatePuzzle(difficulty = 1) {
        const operations = ['+', '-', '*'];
        const operation = operations[Math.floor(Math.random() * operations.length)];
        let difficultyConfig;
        let difficultyName;
        if (difficulty <= 3) {
            difficultyName = 'easy';
        }
        else if (difficulty <= 6) {
            difficultyName = 'medium';
        }
        else {
            difficultyName = 'hard';
        }
        difficultyConfig = this.difficultyLevels[difficultyName];
        const [min, max] = difficultyConfig.range;
        const num1 = Math.floor(Math.random() * (max - min + 1)) + min;
        const num2 = Math.floor(Math.random() * (max - min + 1)) + min;
        let question;
        let answer;
        switch (operation) {
            case '+':
                question = `${num1} + ${num2}`;
                answer = num1 + num2;
                break;
            case '-':
                // Ensure positive result
                const larger = Math.max(num1, num2);
                const smaller = Math.min(num1, num2);
                question = `${larger} - ${smaller}`;
                answer = larger - smaller;
                break;
            case '*':
                // Use smaller numbers for multiplication
                const smallNum1 = Math.floor(Math.random() * 20) + 1;
                const smallNum2 = Math.floor(Math.random() * 20) + 1;
                question = `${smallNum1} × ${smallNum2}`;
                answer = smallNum1 * smallNum2;
                break;
            default:
                question = `${num1} + ${num2}`;
                answer = num1 + num2;
        }
        const puzzle = {
            id: (0, uuid_1.v4)(),
            question,
            answer,
            difficulty,
            timeLimit: difficultyConfig.timeLimit
        };
        logger_1.default.info('Generated new puzzle', {
            puzzleId: puzzle.id,
            question: puzzle.question,
            difficulty: puzzle.difficulty,
            timeLimit: puzzle.timeLimit
        });
        return puzzle;
    }
    /**
     * Validate puzzle solution
     */
    validateSolution(puzzle, userAnswer) {
        const isCorrect = puzzle.answer === userAnswer;
        logger_1.default.info('Puzzle solution validated', {
            puzzleId: puzzle.id,
            correctAnswer: puzzle.answer,
            userAnswer,
            isCorrect
        });
        return isCorrect;
    }
    /**
     * Calculate speed boost based on puzzle difficulty and solve time
     */
    calculateSpeedBoost(puzzle, solveTimeSeconds) {
        const baseBoost = 5; // Base speed increase
        const difficultyMultiplier = puzzle.difficulty * 0.5;
        const timeBonus = Math.max(0, (puzzle.timeLimit - solveTimeSeconds) * 0.2);
        const totalBoost = baseBoost + difficultyMultiplier + timeBonus;
        logger_1.default.info('Speed boost calculated', {
            puzzleId: puzzle.id,
            difficulty: puzzle.difficulty,
            solveTime: solveTimeSeconds,
            timeBonus,
            totalBoost: Math.round(totalBoost * 100) / 100
        });
        return Math.round(totalBoost * 100) / 100;
    }
    /**
     * Generate a sequence of puzzles for a race
     */
    generatePuzzleSequence(count) {
        const puzzles = [];
        for (let i = 0; i < count; i++) {
            // Gradually increase difficulty
            const difficulty = Math.min(1 + Math.floor(i / 2), 10);
            puzzles.push(this.generatePuzzle(difficulty));
        }
        logger_1.default.info('Generated puzzle sequence', {
            count,
            puzzleIds: puzzles.map(p => p.id)
        });
        return puzzles;
    }
}
exports.PuzzleService = PuzzleService;
exports.puzzleService = new PuzzleService();
//# sourceMappingURL=puzzleService.js.map