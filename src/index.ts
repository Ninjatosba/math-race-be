import { createServer } from 'http';
import { app, initializeApp } from './app';
import { movementJob } from './services/movementJob';
import { wsService } from './services/wsService';
import logger from './config/logger';

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        // Initialize the application (database connection, etc.)
        await initializeApp();

        // Create HTTP server for WebSocket
        const httpServer = createServer(app);

        // Initialize WebSocket
        wsService.initialize(httpServer);

        // Start the server
        httpServer.listen(PORT, () => {
            logger.info(`Server started successfully on port ${PORT}`);
            logger.info('Math Puzzle Racing API is ready!');
            logger.info('WebSocket enabled for real-time race updates');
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
            logger.info('  WebSocket: Connect to /socket.io for real-time updates');
        });

        // Graceful shutdown handling
        process.on('SIGTERM', () => {
            logger.info('SIGTERM received, shutting down gracefully');
            movementJob.cleanup();
            wsService.cleanup();
            httpServer.close(() => {
                logger.info('Server closed');
                process.exit(0);
            });
        });

        process.on('SIGINT', () => {
            logger.info('SIGINT received, shutting down gracefully');
            movementJob.cleanup();
            wsService.cleanup();
            httpServer.close(() => {
                logger.info('Server closed');
                process.exit(0);
            });
        });

    } catch (error) {
        logger.error('Failed to start server', { error });
        process.exit(1);
    }
};

startServer();
