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
 * Get all races with pagination support
 * Query parameters:
 * - page: page number (default: 1)
 * - limit: items per page (default: 50, max: 100)
 * - user: filter by user address (optional)
 */
router.get('/races', (req: AuthenticatedRequest, res: Response): void => {
    try {
        logger.info('GET /races');
        logger.info('Getting races list');

        // Parse query parameters
        const page = Math.max(1, parseInt(req.query.page as string) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 50));
        const userAddress = req.query.user as string;

        // Validate user address format if provided
        if (userAddress && !/^0x[a-fA-F0-9]{40}$/.test(userAddress)) {
            res.status(400).json({
                success: false,
                error: 'Invalid user address format'
            });
            return;
        }

        // Get races with pagination
        const result = raceService.getAllRaces(page, limit, userAddress);

        logger.info('Races retrieved successfully', {
            total: result.total,
            page: result.page,
            limit: result.limit,
            returned: result.races.length,
            userFilter: userAddress || 'none'
        });

        res.status(200).json({
            success: true,
            data: {
                races: result.races.map(race => ({
                    id: race.id,
                    creatorAddress: race.creatorAddress,
                    status: race.status,
                    participantCount: race.participants.length,
                    isGhostRace: race.isGhostRace,
                    startTime: race.startTime,
                    endTime: race.endTime,
                    winner: race.winner,
                    raceLength: race.raceLength,
                    // Include current puzzle info if race is started
                    ...(race.status === 'started' && race.currentPuzzle ? {
                        currentPuzzle: {
                            id: race.currentPuzzle.id,
                            difficulty: race.currentPuzzle.difficulty,
                            difficultyLevel: race.currentPuzzle.difficultyLevel
                        }
                    } : {}),
                    // Include participants summary
                    participants: race.participants.map(p => ({
                        address: p.address,
                        position: p.position,
                        puzzlesSolved: p.puzzlesSolved,
                        speed: p.speed
                    }))
                })),
                pagination: {
                    page: result.page,
                    limit: result.limit,
                    total: result.total,
                    totalPages: result.totalPages,
                    hasNext: result.hasNext,
                    hasPrev: result.hasPrev
                }
            }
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
