import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService';
import { AuthenticatedRequest } from '../types';
import logger from '../config/logger';

/**
 * Middleware to authenticate requests using Bearer tokens
 */
export const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        logger.warn('Authentication failed: No token provided', {
            path: req.path,
            method: req.method
        });
        res.status(401).json({
            success: false,
            error: 'Access token required'
        });
        return;
    }

    const user = authService.verifyToken(token);

    if (!user) {
        logger.warn('Authentication failed: Invalid token', {
            path: req.path,
            method: req.method
        });
        res.status(403).json({
            success: false,
            error: 'Invalid or expired token'
        });
        return;
    }

    req.user = user;

    logger.debug('User authenticated', {
        address: user.address,
        path: req.path,
        method: req.method
    });

    next();
};

/**
 * Optional authentication middleware - adds user to request if token is valid, but doesn't require it
 */
export const optionalAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
        const user = authService.verifyToken(token);
        if (user) {
            req.user = user;
            logger.debug('Optional auth: User authenticated', {
                address: user.address,
                path: req.path
            });
        }
    }

    next();
};
