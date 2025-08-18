import { v4 as uuidv4 } from 'uuid';
import { Puzzle } from '../types';
import { PRIME_SEEDS, DIFFICULTY_CONFIG, DifficultyLevel } from '../data/primeSeeds';
import logger from '../config/logger';

export class PuzzleService {
    /**
     * Generate a new prime factorization puzzle based on difficulty
     */
    generatePuzzle(difficulty: number = 1): Puzzle {
        // Determine difficulty level based on puzzle number
        let difficultyLevel: DifficultyLevel;

        if (difficulty <= 3) {
            difficultyLevel = 'easy';
        } else if (difficulty <= 6) {
            difficultyLevel = 'medium';
        } else {
            difficultyLevel = 'hard';
        }

        // Get prime seeds for this difficulty level
        const primeSeeds = PRIME_SEEDS[difficultyLevel];
        const config = DIFFICULTY_CONFIG[difficultyLevel];

        // Randomly select two primes
        const prime1 = primeSeeds[Math.floor(Math.random() * primeSeeds.length)];
        const prime2 = primeSeeds[Math.floor(Math.random() * primeSeeds.length)];

        // Calculate the challenge number (product of two primes)
        const challengeNumber = (BigInt(prime1) * BigInt(prime2)).toString();

        const puzzle: Puzzle = {
            id: uuidv4(),
            challenge: challengeNumber,
            solution: [prime1, prime2],
            difficulty,
            difficultyLevel,
            expectedTime: config.expectedTime,
            generatedAt: new Date()
        };

        logger.info('Generated new prime factorization puzzle', {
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
    validateSolution(puzzle: Puzzle, userFactors: [number, number]): boolean {
        const [factor1, factor2] = userFactors;
        const challengeNumber = BigInt(puzzle.challenge);

        // Check if the factors multiply to the challenge number
        const product = BigInt(factor1) * BigInt(factor2);
        const isValidProduct = product === challengeNumber;

        // Check if both factors are prime (basic primality test)
        const isPrime1 = this.isPrime(factor1);
        const isPrime2 = this.isPrime(factor2);

        const isCorrect = isValidProduct && isPrime1 && isPrime2;

        logger.info('Prime factorization solution validated', {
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
    private isPrime(n: number): boolean {
        if (n < 2) return false;
        if (n === 2) return true;
        if (n % 2 === 0) return false;

        for (let i = 3; i * i <= n; i += 2) {
            if (n % i === 0) return false;
        }

        return true;
    }

    /**
     * Calculate speed boost based on computational difficulty and solve time
     * Rewards faster solving of harder factorization puzzles
     */
    calculateSpeedBoost(puzzle: Puzzle, solveTimeSeconds: number): number {
        const baseBoost = 2; // Reduced base boost for longer races

        // Difficulty multiplier based on puzzle level (reduced for longer races)
        const difficultyMultipliers = {
            easy: 0.5,    // 8-10 digit numbers
            medium: 1.0,  // 12-13 digit numbers  
            hard: 1.5     // 14-16 digit numbers
        };

        const difficultyBoost = puzzle.difficulty * difficultyMultipliers[puzzle.difficultyLevel];

        // Time bonus - reward solving faster than expected
        const timeRatio = solveTimeSeconds / puzzle.expectedTime;
        const timeBonus = Math.max(0, (2 - timeRatio) * 5); // Up to 5 bonus points for fast solving

        // Computational complexity bonus based on challenge number size
        const challengeDigits = puzzle.challenge.length;
        const complexityBonus = Math.max(0, (challengeDigits - 8) * 0.5);

        const totalBoost = baseBoost + difficultyBoost + timeBonus + complexityBonus;

        logger.info('Speed boost calculated for prime factorization', {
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
    generatePuzzleSequence(count: number): Puzzle[] {
        const puzzles: Puzzle[] = [];

        for (let i = 0; i < count; i++) {
            // Gradually increase difficulty - start easy, get harder
            const difficulty = Math.min(1 + Math.floor(i / 2), 10);
            puzzles.push(this.generatePuzzle(difficulty));
        }

        logger.info('Generated prime factorization puzzle sequence', {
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

export const puzzleService = new PuzzleService();
