import { Router, Request, Response } from 'express';
import logger from '../config/logger';

const router = Router();

// Health check endpoint
router.get('/health', (req: Request, res: Response) => {
    logger.info('Health check requested');

    res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        service: 'math-puzzle-be',
        version: '1.0.0',
        uptime: process.uptime()
    });
});

// Ping-pong endpoint
router.get('/ping', (req: Request, res: Response) => {
    logger.info('Ping endpoint called');

    res.status(200).json({
        message: 'pong',
        timestamp: new Date().toISOString()
    });
});

export default router;
