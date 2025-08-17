"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const logger_1 = __importDefault(require("../config/logger"));
const auth_1 = __importDefault(require("./auth"));
const race_1 = __importDefault(require("./race"));
const puzzle_1 = __importDefault(require("./puzzle"));
const raceState_1 = __importDefault(require("./raceState"));
const health_1 = __importDefault(require("./health"));
const router = (0, express_1.Router)();
// Legacy ping endpoint
router.get('/ping', (req, res) => {
    logger_1.default.info('Ping called');
    res.json({ message: 'pong' });
});
// API info endpoint
router.get('/', (req, res) => {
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
router.use('/auth', auth_1.default);
router.use('/race', race_1.default);
router.use('/puzzle', puzzle_1.default);
router.use('/raceState', raceState_1.default);
router.use('/', health_1.default);
exports.default = router;
//# sourceMappingURL=api.js.map