"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = exports.AuthService = void 0;
const ethers_1 = require("ethers");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const logger_1 = __importDefault(require("../config/logger"));
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const SESSION_DURATION = '24h';
// In-memory storage for active sessions
const activeSessions = new Map();
class AuthService {
    /**
     * Verify wallet signature and create session
     */
    async login(loginData) {
        try {
            const { address, signature, nonce } = loginData;
            // Verify the signature
            const recoveredAddress = ethers_1.ethers.verifyMessage(nonce, signature);
            logger_1.default.info('Signature verification', {
                providedAddress: address,
                recoveredAddress: recoveredAddress,
                nonce: nonce
            });
            // Compare addresses (case insensitive)
            if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
                logger_1.default.warn('Address mismatch in login attempt', {
                    provided: address,
                    recovered: recoveredAddress
                });
                return {
                    success: false,
                    error: 'Invalid signature: address mismatch'
                };
            }
            // Create session token
            const sessionToken = jsonwebtoken_1.default.sign({
                address: address.toLowerCase(),
                loginTime: new Date().toISOString()
            }, JWT_SECRET, { expiresIn: SESSION_DURATION });
            // Store session
            const user = {
                address: address.toLowerCase(),
                sessionToken,
                loginTime: new Date()
            };
            activeSessions.set(address.toLowerCase(), user);
            logger_1.default.info('User logged in successfully', { address: address.toLowerCase() });
            return {
                success: true,
                token: sessionToken
            };
        }
        catch (error) {
            logger_1.default.error('Login error', { error });
            return {
                success: false,
                error: 'Authentication failed'
            };
        }
    }
    /**
     * Verify session token and return user
     */
    verifyToken(token) {
        try {
            const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
            const user = activeSessions.get(decoded.address);
            if (!user || user.sessionToken !== token) {
                return null;
            }
            return user;
        }
        catch (error) {
            logger_1.default.error('Token verification failed', { error });
            return null;
        }
    }
    /**
     * Get user by address
     */
    getUserByAddress(address) {
        return activeSessions.get(address.toLowerCase()) || null;
    }
    /**
     * Logout user
     */
    logout(address) {
        const normalizedAddress = address.toLowerCase();
        const wasLoggedIn = activeSessions.has(normalizedAddress);
        activeSessions.delete(normalizedAddress);
        if (wasLoggedIn) {
            logger_1.default.info('User logged out', { address: normalizedAddress });
        }
        return wasLoggedIn;
    }
    /**
     * Check if user is logged in
     */
    isLoggedIn(address) {
        return activeSessions.has(address.toLowerCase());
    }
    /**
     * Get all active sessions (for debugging)
     */
    getActiveSessions() {
        return Array.from(activeSessions.values());
    }
}
exports.AuthService = AuthService;
exports.authService = new AuthService();
//# sourceMappingURL=authService.js.map