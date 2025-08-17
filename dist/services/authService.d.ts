import { User, LoginRequest } from '../types';
export declare class AuthService {
    /**
     * Verify wallet signature and create session
     */
    login(loginData: LoginRequest): Promise<{
        success: boolean;
        token?: string;
        error?: string;
    }>;
    /**
     * Verify session token and return user
     */
    verifyToken(token: string): User | null;
    /**
     * Get user by address
     */
    getUserByAddress(address: string): User | null;
    /**
     * Logout user
     */
    logout(address: string): boolean;
    /**
     * Check if user is logged in
     */
    isLoggedIn(address: string): boolean;
    /**
     * Get all active sessions (for debugging)
     */
    getActiveSessions(): User[];
}
export declare const authService: AuthService;
