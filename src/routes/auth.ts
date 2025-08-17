import { Router, Request, Response } from 'express';
import { authService } from '../services/authService';
import { LoginRequest } from '../types';
import logger from '../config/logger';

const router = Router();

/**
 * POST /login
 * Authenticate user with wallet signature
 */
router.post('/login', async (req: Request, res: Response): Promise<void> => {
    try {
        const { address, signature, nonce }: LoginRequest = req.body;

        // Validate request data
        if (!address || !signature || !nonce) {
            res.status(400).json({
                success: false,
                error: 'Missing required fields: address, signature, nonce'
            });
            return;
        }

        // Validate address format (case insensitive)
        if (!/^0x[a-fA-F0-9]{40}$/i.test(address)) {
            res.status(400).json({
                success: false,
                error: 'Invalid wallet address format'
            });
            return;
        }

        logger.info('Login attempt', {
            address: address.toLowerCase(),
            nonce
        });

        // Attempt login
        const result = await authService.login({ address, signature, nonce });

        if (result.success) {
            res.status(200).json({
                success: true,
                token: result.token,
                address: address.toLowerCase(),
                message: 'Login successful'
            });
        } else {
            res.status(401).json({
                success: false,
                error: result.error || 'Authentication failed'
            });
        }

    } catch (error) {
        logger.error('Login endpoint error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

/**
 * POST /logout
 * Logout user (invalidate session)
 */
router.post('/logout', (req: Request, res: Response): void => {
    try {
        const { address } = req.body;

        if (!address) {
            res.status(400).json({
                success: false,
                error: 'Address required for logout'
            });
            return;
        }

        const wasLoggedIn = authService.logout(address);

        res.status(200).json({
            success: true,
            message: wasLoggedIn ? 'Logged out successfully' : 'User was not logged in'
        });

    } catch (error) {
        logger.error('Logout endpoint error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

/**
 * GET /session
 * Check current session status
 */
router.get('/session', (req: Request, res: Response): void => {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            res.status(401).json({
                success: false,
                error: 'No token provided'
            });
            return;
        }

        const user = authService.verifyToken(token);

        if (!user) {
            res.status(401).json({
                success: false,
                error: 'Invalid or expired token'
            });
            return;
        }

        res.status(200).json({
            success: true,
            user: {
                address: user.address,
                loginTime: user.loginTime
            }
        });

    } catch (error) {
        logger.error('Session check error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

export default router;
