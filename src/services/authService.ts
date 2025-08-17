import { ethers } from 'ethers';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { User, LoginRequest } from '../types';
import logger from '../config/logger';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const SESSION_DURATION = '24h';

// In-memory storage for active sessions
const activeSessions = new Map<string, User>();

export class AuthService {
    /**
     * Verify wallet signature and create session
     */
    async login(loginData: LoginRequest): Promise<{ success: boolean; token?: string; error?: string }> {
        try {
            const { address, signature, nonce } = loginData;

            // Verify the signature
            const recoveredAddress = ethers.verifyMessage(nonce, signature);

            logger.info('Signature verification', {
                providedAddress: address,
                recoveredAddress: recoveredAddress,
                nonce: nonce
            });

            // Compare addresses (case insensitive)
            if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
                logger.warn('Address mismatch in login attempt', {
                    provided: address,
                    recovered: recoveredAddress
                });
                return {
                    success: false,
                    error: 'Invalid signature: address mismatch'
                };
            }

            // Create session token
            const sessionToken = jwt.sign(
                {
                    address: address.toLowerCase(),
                    loginTime: new Date().toISOString()
                },
                JWT_SECRET,
                { expiresIn: SESSION_DURATION }
            );

            // Store session
            const user: User = {
                address: address.toLowerCase(),
                sessionToken,
                loginTime: new Date()
            };

            activeSessions.set(address.toLowerCase(), user);

            logger.info('User logged in successfully', { address: address.toLowerCase() });

            return {
                success: true,
                token: sessionToken
            };

        } catch (error) {
            logger.error('Login error', { error });
            return {
                success: false,
                error: 'Authentication failed'
            };
        }
    }

    /**
     * Verify session token and return user
     */
    verifyToken(token: string): User | null {
        try {
            const decoded = jwt.verify(token, JWT_SECRET) as any;
            const user = activeSessions.get(decoded.address);

            if (!user || user.sessionToken !== token) {
                return null;
            }

            return user;
        } catch (error) {
            logger.error('Token verification failed', { error });
            return null;
        }
    }

    /**
     * Get user by address
     */
    getUserByAddress(address: string): User | null {
        return activeSessions.get(address.toLowerCase()) || null;
    }

    /**
     * Logout user
     */
    logout(address: string): boolean {
        const normalizedAddress = address.toLowerCase();
        const wasLoggedIn = activeSessions.has(normalizedAddress);
        activeSessions.delete(normalizedAddress);

        if (wasLoggedIn) {
            logger.info('User logged out', { address: normalizedAddress });
        }

        return wasLoggedIn;
    }

    /**
     * Check if user is logged in
     */
    isLoggedIn(address: string): boolean {
        return activeSessions.has(address.toLowerCase());
    }

    /**
     * Get all active sessions (for debugging)
     */
    getActiveSessions(): User[] {
        return Array.from(activeSessions.values());
    }
}

export const authService = new AuthService();
