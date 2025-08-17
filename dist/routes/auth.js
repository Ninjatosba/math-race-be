"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authService_1 = require("../services/authService");
const logger_1 = __importDefault(require("../config/logger"));
const router = (0, express_1.Router)();
/**
 * POST /login
 * Authenticate user with wallet signature
 */
router.post('/login', async (req, res) => {
    try {
        const { address, signature, nonce } = req.body;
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
        logger_1.default.info('Login attempt', {
            address: address.toLowerCase(),
            nonce
        });
        // Attempt login
        const result = await authService_1.authService.login({ address, signature, nonce });
        if (result.success) {
            res.status(200).json({
                success: true,
                token: result.token,
                address: address.toLowerCase(),
                message: 'Login successful'
            });
        }
        else {
            res.status(401).json({
                success: false,
                error: result.error || 'Authentication failed'
            });
        }
    }
    catch (error) {
        logger_1.default.error('Login endpoint error', { error });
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
router.post('/logout', (req, res) => {
    try {
        const { address } = req.body;
        if (!address) {
            res.status(400).json({
                success: false,
                error: 'Address required for logout'
            });
            return;
        }
        const wasLoggedIn = authService_1.authService.logout(address);
        res.status(200).json({
            success: true,
            message: wasLoggedIn ? 'Logged out successfully' : 'User was not logged in'
        });
    }
    catch (error) {
        logger_1.default.error('Logout endpoint error', { error });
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
router.get('/session', (req, res) => {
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
        const user = authService_1.authService.verifyToken(token);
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
    }
    catch (error) {
        logger_1.default.error('Session check error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map