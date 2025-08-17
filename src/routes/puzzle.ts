import { Router, Response } from 'express';
import { raceService } from '../services/raceService';
import { AuthenticatedRequest, SolvePuzzleRequest } from '../types';
import { authenticateToken } from '../middleware/authMiddleware';
import logger from '../config/logger';

const router = Router();

// Apply authentication to all puzzle routes
router.use(authenticateToken);

/**
 * GET /puzzle/:raceId
 * Get current puzzle for a race
 */
router.get('/puzzle/:raceId', (req: AuthenticatedRequest, res: Response): void => {
    try {
        if (!req.user) {
            res.status(401).json({
                success: false,
                error: 'Authentication required'
            });
            return;
        }

        const { raceId } = req.params;

        if (!raceId) {
            res.status(400).json({
                success: false,
                error: 'Race ID is required'
            });
            return;
        }

        const race = raceService.getRace(raceId);

        if (!race) {
            res.status(404).json({
                success: false,
                error: 'Race not found'
            });
            return;
        }

        // Check if user is participant in this race
        const isParticipant = race.participants.some(p => p.address === req.user!.address);
        if (!isParticipant) {
            res.status(403).json({
                success: false,
                error: 'You are not a participant in this race'
            });
            return;
        }

        if (race.status === 'waiting') {
            res.status(400).json({
                success: false,
                error: 'Race has not started yet'
            });
            return;
        }

        if (race.status === 'finished') {
            res.status(400).json({
                success: false,
                error: 'Race has finished'
            });
            return;
        }

        if (!race.currentPuzzle) {
            res.status(400).json({
                success: false,
                error: 'No current puzzle available'
            });
            return;
        }

        logger.info('Puzzle requested', {
            raceId,
            userAddress: req.user.address,
            puzzleId: race.currentPuzzle.id
        });

        res.status(200).json({
            success: true,
            puzzle: {
                id: race.currentPuzzle.id,
                challenge: race.currentPuzzle.challenge,
                difficulty: race.currentPuzzle.difficulty,
                difficultyLevel: race.currentPuzzle.difficultyLevel,
                expectedTime: race.currentPuzzle.expectedTime,
                description: `Find two prime factors of: ${race.currentPuzzle.challenge}`
            },
            raceInfo: {
                status: race.status,
                participantCount: race.participants.length
            }
        });

    } catch (error) {
        logger.error('Get puzzle error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

/**
 * POST /solvePuzzle
 * Submit solution for current puzzle
 */
router.post('/solvePuzzle', (req: AuthenticatedRequest, res: Response): void => {
    try {
        if (!req.user) {
            res.status(401).json({
                success: false,
                error: 'Authentication required'
            });
            return;
        }

        const { raceId, factors }: SolvePuzzleRequest = req.body;

        if (!raceId || !factors) {
            res.status(400).json({
                success: false,
                error: 'Race ID and factors are required'
            });
            return;
        }

        if (!Array.isArray(factors) || factors.length !== 2) {
            res.status(400).json({
                success: false,
                error: 'Factors must be an array of exactly 2 numbers'
            });
            return;
        }

        if (!factors.every(f => typeof f === 'number' && f > 0 && Number.isInteger(f))) {
            res.status(400).json({
                success: false,
                error: 'Both factors must be positive integers'
            });
            return;
        }

        logger.info('Puzzle solution attempt', {
            raceId,
            userAddress: req.user.address,
            factors: `${factors[0]} × ${factors[1]}`
        });

        const result = raceService.solvePuzzle(raceId, req.user.address, factors as [number, number]);

        if (result.success) {
            if (result.raceFinished) {
                res.status(200).json({
                    success: true,
                    message: 'Puzzle solved correctly! Race finished!',
                    raceFinished: true,
                    winner: result.winner,
                    finalMessage: `Congratulations! ${result.winner} won the race!`
                });
            } else {
                res.status(200).json({
                    success: true,
                    message: 'Puzzle solved correctly!',
                    nextPuzzle: {
                        id: result.newPuzzle!.id,
                        challenge: result.newPuzzle!.challenge,
                        difficulty: result.newPuzzle!.difficulty,
                        difficultyLevel: result.newPuzzle!.difficultyLevel,
                        expectedTime: result.newPuzzle!.expectedTime,
                        description: `Find two prime factors of: ${result.newPuzzle!.challenge}`
                    },
                    raceFinished: false
                });
            }
        } else {
            res.status(400).json({
                success: false,
                error: result.error
            });
        }

    } catch (error) {
        logger.error('Solve puzzle error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

/**
 * GET /puzzleHistory/:raceId
 * Get history of solved puzzles for a race (optional feature)
 */
router.get('/puzzleHistory/:raceId', (req: AuthenticatedRequest, res: Response): void => {
    try {
        if (!req.user) {
            res.status(401).json({
                success: false,
                error: 'Authentication required'
            });
            return;
        }

        const { raceId } = req.params;
        const race = raceService.getRace(raceId);

        if (!race) {
            res.status(404).json({
                success: false,
                error: 'Race not found'
            });
            return;
        }

        // Check if user is participant
        const isParticipant = race.participants.some(p => p.address === req.user!.address);
        if (!isParticipant) {
            res.status(403).json({
                success: false,
                error: 'You are not a participant in this race'
            });
            return;
        }

        // For now, just return participant puzzle solve counts
        // In a more advanced implementation, you might store puzzle history
        const puzzleHistory = race.participants.map(participant => ({
            address: participant.address,
            puzzlesSolved: participant.puzzlesSolved,
            currentSpeed: participant.speed,
            position: participant.position
        }));

        res.status(200).json({
            success: true,
            raceId,
            puzzleHistory,
            raceStatus: race.status
        });

    } catch (error) {
        logger.error('Get puzzle history error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

export default router;
