"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.optionalAuth = exports.authenticateToken = void 0;
const authService_1 = require("../services/authService");
const logger_1 = __importDefault(require("../config/logger"));
/**
 * Middleware to authenticate requests using Bearer tokens
 */
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    if (!token) {
        logger_1.default.warn('Authentication failed: No token provided', {
            path: req.path,
            method: req.method
        });
        res.status(401).json({
            success: false,
            error: 'Access token required'
        });
        return;
    }
    const user = authService_1.authService.verifyToken(token);
    if (!user) {
        logger_1.default.warn('Authentication failed: Invalid token', {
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
    logger_1.default.debug('User authenticated', {
        address: user.address,
        path: req.path,
        method: req.method
    });
    next();
};
exports.authenticateToken = authenticateToken;
/**
 * Optional authentication middleware - adds user to request if token is valid, but doesn't require it
 */
const optionalAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];
    if (token) {
        const user = authService_1.authService.verifyToken(token);
        if (user) {
            req.user = user;
            logger_1.default.debug('Optional auth: User authenticated', {
                address: user.address,
                path: req.path
            });
        }
    }
    next();
};
exports.optionalAuth = optionalAuth;
//# sourceMappingURL=authMiddleware.js.map