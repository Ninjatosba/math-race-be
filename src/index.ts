import { app, initializeApp } from './app';
import logger from './config/logger';

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        // Initialize the application (database connection, etc.)
        await initializeApp();

        // Start the server
        app.listen(PORT, () => {
            logger.info(`Server started successfully on port ${PORT}`);
            logger.info('Math Puzzle Racing API is ready!');
            logger.info('Available endpoints:');
            logger.info('  GET /api/ - API documentation');
            logger.info('  POST /api/auth/login - Wallet authentication');
            logger.info('  POST /api/race/createRace - Create new race');
            logger.info('  POST /api/race/joinRace - Join existing race');
            logger.info('  POST /api/race/startRace - Start race');
            logger.info('  GET /api/puzzle/puzzle/:raceId - Get current puzzle');
            logger.info('  POST /api/puzzle/solvePuzzle - Submit puzzle solution');
            logger.info('  GET /api/raceState/raceState/:raceId - Get race state');
            logger.info('  GET /api/ping - Legacy ping/pong endpoint');
            logger.info('  GET /api/health - Health check');
        });
    } catch (error) {
        logger.error('Failed to start server', { error });
        process.exit(1);
    }
};

startServer();
