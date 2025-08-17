"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.puzzleService = exports.PuzzleService = void 0;
const uuid_1 = require("uuid");
const primeSeeds_1 = require("../data/primeSeeds");
const logger_1 = __importDefault(require("../config/logger"));
class PuzzleService {
    /**
     * Generate a new prime factorization puzzle based on difficulty
     */
    generatePuzzle(difficulty = 1) {
        // Determine difficulty level based on puzzle number
        let difficultyLevel;
        if (difficulty <= 3) {
            difficultyLevel = 'easy';
        }
        else if (difficulty <= 6) {
            difficultyLevel = 'medium';
        }
        else {
            difficultyLevel = 'hard';
        }
        // Get prime seeds for this difficulty level
        const primeSeeds = primeSeeds_1.PRIME_SEEDS[difficultyLevel];
        const config = primeSeeds_1.DIFFICULTY_CONFIG[difficultyLevel];
        // Randomly select two primes
        const prime1 = primeSeeds[Math.floor(Math.random() * primeSeeds.length)];
        const prime2 = primeSeeds[Math.floor(Math.random() * primeSeeds.length)];
        // Calculate the challenge number (product of two primes)
        const challengeNumber = (BigInt(prime1) * BigInt(prime2)).toString();
        const puzzle = {
            id: (0, uuid_1.v4)(),
            challenge: challengeNumber,
            solution: [prime1, prime2],
            difficulty,
            difficultyLevel,
            expectedTime: config.expectedTime,
            generatedAt: new Date()
        };
        logger_1.default.info('Generated new prime factorization puzzle', {
            puzzleId: puzzle.id,
            challenge: challengeNumber,
            difficultyLevel,
            difficulty,
            expectedTime: config.expectedTime,
            primeFactors: `${prime1} × ${prime2}`
        });
        return puzzle;
    }
    /**
     * Validate prime factorization solution
     * Accepts any valid pair of prime factors that multiply to the challenge number
     */
    validateSolution(puzzle, userFactors) {
        const [factor1, factor2] = userFactors;
        const challengeNumber = BigInt(puzzle.challenge);
        // Check if the factors multiply to the challenge number
        const product = BigInt(factor1) * BigInt(factor2);
        const isValidProduct = product === challengeNumber;
        // Check if both factors are prime (basic primality test)
        const isPrime1 = this.isPrime(factor1);
        const isPrime2 = this.isPrime(factor2);
        const isCorrect = isValidProduct && isPrime1 && isPrime2;
        logger_1.default.info('Prime factorization solution validated', {
            puzzleId: puzzle.id,
            challenge: puzzle.challenge,
            userFactors: `${factor1} × ${factor2}`,
            expectedProduct: puzzle.challenge,
            actualProduct: product.toString(),
            isPrime1,
            isPrime2,
            isCorrect
        });
        return isCorrect;
    }
    /**
     * Basic primality test for validation
     */
    isPrime(n) {
        if (n < 2)
            return false;
        if (n === 2)
            return true;
        if (n % 2 === 0)
            return false;
        for (let i = 3; i * i <= n; i += 2) {
            if (n % i === 0)
                return false;
        }
        return true;
    }
    /**
     * Calculate speed boost based on computational difficulty and solve time
     * Rewards faster solving of harder factorization puzzles
     */
    calculateSpeedBoost(puzzle, solveTimeSeconds) {
        const baseBoost = 10; // Increased base boost for computational work
        // Difficulty multiplier based on puzzle level
        const difficultyMultipliers = {
            easy: 1.0, // 8-10 digit numbers
            medium: 2.5, // 12-13 digit numbers  
            hard: 5.0 // 14-16 digit numbers
        };
        const difficultyBoost = puzzle.difficulty * difficultyMultipliers[puzzle.difficultyLevel];
        // Time bonus - reward solving faster than expected
        const timeRatio = solveTimeSeconds / puzzle.expectedTime;
        const timeBonus = Math.max(0, (2 - timeRatio) * 5); // Up to 5 bonus points for fast solving
        // Computational complexity bonus based on challenge number size
        const challengeDigits = puzzle.challenge.length;
        const complexityBonus = Math.max(0, (challengeDigits - 8) * 0.5);
        const totalBoost = baseBoost + difficultyBoost + timeBonus + complexityBonus;
        logger_1.default.info('Speed boost calculated for prime factorization', {
            puzzleId: puzzle.id,
            difficultyLevel: puzzle.difficultyLevel,
            difficulty: puzzle.difficulty,
            solveTime: solveTimeSeconds,
            expectedTime: puzzle.expectedTime,
            timeRatio: Math.round(timeRatio * 100) / 100,
            challengeDigits,
            baseBoost,
            difficultyBoost,
            timeBonus: Math.round(timeBonus * 100) / 100,
            complexityBonus: Math.round(complexityBonus * 100) / 100,
            totalBoost: Math.round(totalBoost * 100) / 100
        });
        return Math.round(totalBoost * 100) / 100;
    }
    /**
     * Generate a sequence of progressively harder puzzles for a race
     */
    generatePuzzleSequence(count) {
        const puzzles = [];
        for (let i = 0; i < count; i++) {
            // Gradually increase difficulty - start easy, get harder
            const difficulty = Math.min(1 + Math.floor(i / 2), 10);
            puzzles.push(this.generatePuzzle(difficulty));
        }
        logger_1.default.info('Generated prime factorization puzzle sequence', {
            count,
            puzzleIds: puzzles.map(p => p.id),
            difficultyProgression: puzzles.map(p => ({
                difficulty: p.difficulty,
                level: p.difficultyLevel,
                digits: p.challenge.length
            }))
        });
        return puzzles;
    }
}
exports.PuzzleService = PuzzleService;
exports.puzzleService = new PuzzleService();
//# sourceMappingURL=puzzleService.js.map