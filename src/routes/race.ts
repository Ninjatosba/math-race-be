import { Router, Response } from 'express';
import { raceService } from '../services/raceService';
import { AuthenticatedRequest, CreateRaceRequest, JoinRaceRequest, StartRaceRequest } from '../types';
import { authenticateToken } from '../middleware/authMiddleware';
import logger from '../config/logger';

const router = Router();

// Apply authentication to all race routes
router.use(authenticateToken);

/**
 * POST /createRace
 * Create a new race
 */
router.post('/createRace', (req: AuthenticatedRequest, res: Response): void => {
    try {
        if (!req.user) {
            res.status(401).json({
                success: false,
                error: 'Authentication required'
            });
            return;
        }

        const { isGhostRace = false }: CreateRaceRequest = req.body;

        logger.info('Creating race', {
            creator: req.user.address,
            isGhostRace
        });

        const race = raceService.createRace(req.user.address, isGhostRace);

        res.status(201).json({
            success: true,
            race: {
                id: race.id,
                creator: race.creatorAddress,
                status: race.status,
                participants: race.participants.map(p => ({
                    address: p.address,
                    position: p.position,
                    speed: p.speed,
                    puzzlesSolved: p.puzzlesSolved
                })),
                isGhostRace: race.isGhostRace,
                raceLength: race.raceLength
            }
        });

    } catch (error) {
        logger.error('Create race error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

/**
 * POST /joinRace
 * Join an existing race
 */
router.post('/joinRace', (req: AuthenticatedRequest, res: Response): void => {
    try {
        if (!req.user) {
            res.status(401).json({
                success: false,
                error: 'Authentication required'
            });
            return;
        }

        const { raceId }: JoinRaceRequest = req.body;

        if (!raceId) {
            res.status(400).json({
                success: false,
                error: 'Race ID is required'
            });
            return;
        }

        logger.info('User attempting to join race', {
            userAddress: req.user.address,
            raceId
        });

        const result = raceService.joinRace(raceId, req.user.address);

        if (result.success) {
            res.status(200).json({
                success: true,
                race: {
                    id: result.race!.id,
                    creator: result.race!.creatorAddress,
                    status: result.race!.status,
                    participants: result.race!.participants.map(p => ({
                        address: p.address,
                        position: p.position,
                        speed: p.speed,
                        puzzlesSolved: p.puzzlesSolved
                    })),
                    isGhostRace: result.race!.isGhostRace,
                    raceLength: result.race!.raceLength
                },
                message: 'Successfully joined race'
            });
        } else {
            res.status(400).json({
                success: false,
                error: result.error
            });
        }

    } catch (error) {
        logger.error('Join race error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

/**
 * POST /startRace
 * Start a race
 */
router.post('/startRace', (req: AuthenticatedRequest, res: Response): void => {
    try {
        if (!req.user) {
            res.status(401).json({
                success: false,
                error: 'Authentication required'
            });
            return;
        }

        const { raceId }: StartRaceRequest = req.body;

        if (!raceId) {
            res.status(400).json({
                success: false,
                error: 'Race ID is required'
            });
            return;
        }

        // Check if user is the race creator
        const race = raceService.getRace(raceId);
        if (!race) {
            res.status(404).json({
                success: false,
                error: 'Race not found'
            });
            return;
        }

        if (race.creatorAddress !== req.user.address) {
            res.status(403).json({
                success: false,
                error: 'Only race creator can start the race'
            });
            return;
        }

        logger.info('Starting race', {
            raceId,
            creator: req.user.address
        });

        const result = raceService.startRace(raceId);

        if (result.success) {
            res.status(200).json({
                success: true,
                message: 'Race started successfully',
                puzzle: {
                    id: result.puzzle!.id,
                    challenge: result.puzzle!.challenge,
                    difficulty: result.puzzle!.difficulty,
                    difficultyLevel: result.puzzle!.difficultyLevel,
                    expectedTime: result.puzzle!.expectedTime,
                    description: `Find two prime factors of: ${result.puzzle!.challenge}`
                }
            });
        } else {
            res.status(400).json({
                success: false,
                error: result.error
            });
        }

    } catch (error) {
        logger.error('Start race error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

/**
 * GET /races
 * Get all races (for debugging/admin purposes)
 */
router.get('/races', (req: AuthenticatedRequest, res: Response): void => {
    try {
        // This is a simple implementation - in production you might want pagination
        // and filtering by user's races only
        res.status(200).json({
            success: true,
            message: 'Use specific race endpoints to interact with races',
            availableEndpoints: [
                'POST /createRace - Create new race',
                'POST /joinRace - Join existing race',
                'POST /startRace - Start race (creator only)',
                'GET /raceState/:raceId - Get race status'
            ]
        });
    } catch (error) {
        logger.error('Get races error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

export default router;
