import { Router, Request, Response } from 'express';
import logger from '../config/logger';
import authRoutes from './auth';
import raceRoutes from './race';
import puzzleRoutes from './puzzle';
import raceStateRoutes from './raceState';
import healthRoutes from './health';

const router = Router();

// Legacy ping endpoint
router.get('/ping', (req: Request, res: Response) => {
    logger.info('Ping called');
    res.json({ message: 'pong' });
});

// API info endpoint
router.get('/', (req: Request, res: Response) => {
    res.json({
        name: 'Math Puzzle Racing API',
        version: '1.0.0',
        description: 'Backend API for crypto wallet authenticated puzzle racing game',
        endpoints: {
            authentication: {
                'POST /auth/login': 'Login with wallet signature',
                'POST /auth/logout': 'Logout user',
                'GET /auth/session': 'Check session status'
            },
            racing: {
                'POST /race/createRace': 'Create new race',
                'POST /race/joinRace': 'Join existing race',
                'POST /race/startRace': 'Start race (creator only)',
                'GET /race/races': 'Get race info'
            },
            puzzles: {
                'GET /puzzle/puzzle/:raceId': 'Get current puzzle',
                'POST /puzzle/solvePuzzle': 'Submit puzzle solution',
                'GET /puzzle/puzzleHistory/:raceId': 'Get puzzle history'
            },
            raceState: {
                'GET /raceState/raceState/:raceId': 'Get race state',
                'GET /raceState/leaderboard/:raceId': 'Get race leaderboard',
                'GET /raceState/raceStats/:raceId': 'Get detailed race statistics'
            },

            legacy: {
                'GET /ping': 'Simple ping-pong endpoint'
            }
        },
        authentication: 'Bearer token required for protected endpoints',
        walletSignature: 'Use MetaMask or similar to sign nonce for authentication'
    });
});

// Mount route modules
router.use('/auth', authRoutes);
router.use('/race', raceRoutes);
router.use('/puzzle', puzzleRoutes);
router.use('/raceState', raceStateRoutes);
router.use('/', healthRoutes);

export default router;