import { Server as SocketIOServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import logger from '../config/logger';

/**
 * Simple WebSocket service for race position updates
 */
class WSService {
    private io: SocketIOServer | null = null;

    initialize(httpServer: HttpServer): void {
        this.io = new SocketIOServer(httpServer, {
            cors: {
                origin: "*",
                methods: ["GET", "POST"]
            }
        });

        this.io.on('connection', (socket) => {
            logger.debug('Client connected', { socketId: socket.id });

            socket.on('join-race', (raceId: string) => {
                socket.join(raceId);
                logger.info('Client joined race room', { socketId: socket.id, raceId });
            });

            socket.on('leave-race', (data: { raceId: string }) => {
                socket.leave(`race-${data.raceId}`);
                logger.debug('Client left race room', { socketId: socket.id, raceId: data.raceId });
            });

            socket.on('disconnect', () => {
                logger.debug('Client disconnected', { socketId: socket.id });
            });
        });

        logger.info('WebSocket service initialized');
    }

    /**
     * Broadcast race positions to all clients in race room
     */
    broadcastRacePositions(raceId: string, positions: Array<{
        address: string;
        position: number;
        speed: number;
        puzzlesSolved: number;
    }>): void {
        if (!this.io) return;

        this.io.to(raceId).emit('race-positions-update', {
            raceId,
            positions,
            timestamp: Date.now()
        });

        logger.info('WebSocket: Broadcasted race positions', {
            raceId: raceId.substring(0, 8),
            positionsCount: positions.length,
            positions: positions.map(p => ({
                addr: p.address.substring(0, 8) + '...',
                pos: p.position.toFixed(2),
                speed: p.speed
            }))
        });
    }

    /**
     * Broadcast race finished event
     */
    broadcastRaceFinished(raceId: string, winner: string, finalPositions: any[]): void {
        if (!this.io) return;

        this.io.to(raceId).emit('race-finished', {
            raceId,
            winner,
            finalPositions,
            timestamp: Date.now()
        });

        logger.info('Broadcasted race finished', { raceId, winner });
    }

    cleanup(): void {
        if (this.io) {
            this.io.close();
            this.io = null;
        }
        logger.info('WebSocket service cleaned up');
    }
}

export const wsService = new WSService();
