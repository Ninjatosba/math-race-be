"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const logger_1 = __importDefault(require("./config/logger"));
const PORT = process.env.PORT || 3000;
const startServer = async () => {
    try {
        // Initialize the application (database connection, etc.)
        await (0, app_1.initializeApp)();
        // Start the server
        app_1.app.listen(PORT, () => {
            logger_1.default.info(`Server started successfully on port ${PORT}`);
            logger_1.default.info('Math Puzzle Racing API is ready!');
            logger_1.default.info('Available endpoints:');
            logger_1.default.info('  GET /api/ - API documentation');
            logger_1.default.info('  POST /api/auth/login - Wallet authentication');
            logger_1.default.info('  POST /api/race/createRace - Create new race');
            logger_1.default.info('  POST /api/race/joinRace - Join existing race');
            logger_1.default.info('  POST /api/race/startRace - Start race');
            logger_1.default.info('  GET /api/puzzle/puzzle/:raceId - Get current puzzle');
            logger_1.default.info('  POST /api/puzzle/solvePuzzle - Submit puzzle solution');
            logger_1.default.info('  GET /api/raceState/raceState/:raceId - Get race state');
            logger_1.default.info('  GET /api/ping - Legacy ping/pong endpoint');
            logger_1.default.info('  GET /api/health - Health check');
        });
    }
    catch (error) {
        logger_1.default.error('Failed to start server', { error });
        process.exit(1);
    }
};
startServer();
//# sourceMappingURL=index.js.map