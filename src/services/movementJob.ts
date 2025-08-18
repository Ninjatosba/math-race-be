import { raceService } from './raceService';
import { wsService } from './wsService';
import logger from '../config/logger';

/**
 * Simple movement job that updates car positions
 * Runs every 500ms for active races
 */
class MovementJob {
    private activeRaces = new Set<string>();
    private intervals = new Map<string, NodeJS.Timeout>();
    private readonly UPDATE_INTERVAL = 500; // 500ms
    private readonly BASE_SPEED = 1; // units per second
    private readonly RACE_LENGTH = 100; // Race finish line

    /**
     * Start movement for a race
     */
    startRace(raceId: string): void {
        if (this.activeRaces.has(raceId)) {
            return; // Already running
        }

        this.activeRaces.add(raceId);

        const intervalId = setInterval(() => {
            this.updateRacePositions(raceId);
        }, this.UPDATE_INTERVAL);

        this.intervals.set(raceId, intervalId);

        logger.info('Movement job started for race', { raceId, updateInterval: this.UPDATE_INTERVAL });

        // Immediate first update to test
        setTimeout(() => {
            logger.info('Running first movement update for race', { raceId });
            this.updateRacePositions(raceId);
        }, 1000);
    }

    /**
     * Stop movement for a race
     */
    stopRace(raceId: string): void {
        const intervalId = this.intervals.get(raceId);
        if (intervalId) {
            clearInterval(intervalId);
            this.intervals.delete(raceId);
        }

        this.activeRaces.delete(raceId);
        logger.info('Movement job stopped for race', { raceId });
    }

    /**
 * Update positions for all participants in a race
 */
    private updateRacePositions(raceId: string): void {
        const race = raceService.getRace(raceId);
        if (!race || race.status !== 'started') {
            this.stopRace(raceId);
            return;
        }

        const timeElapsed = this.UPDATE_INTERVAL / 1000; // Convert to seconds
        let winner: string | null = null;

        for (const participant of race.participants) {
            // Simple movement: position += speed * time
            participant.position += participant.speed * timeElapsed;

            // Check if participant finished
            if (participant.position >= this.RACE_LENGTH && !winner) {
                winner = participant.address;
            }
        }

        // Prepare position data for WebSocket broadcast
        const positions = race.participants.map(p => ({
            address: p.address,
            position: Math.round(p.position * 100) / 100,
            speed: p.speed,
            puzzlesSolved: p.puzzlesSolved
        }));

        // Broadcast positions via WebSocket
        wsService.broadcastRacePositions(raceId, positions);

        // If someone won, finish the race
        if (winner) {
            this.finishRace(raceId, winner, positions);
        }

        logger.debug('Updated positions for race', {
            raceId,
            positions: positions.map(p => ({
                address: p.address.substring(0, 8) + '...',
                position: p.position,
                speed: p.speed
            }))
        });
    }

    /**
     * Finish the race when someone wins
     */
    private finishRace(raceId: string, winner: string, finalPositions: any[]): void {
        this.stopRace(raceId);

        const race = raceService.getRace(raceId);
        if (race) {
            race.status = 'finished';
            race.endTime = new Date();
            race.winner = winner;

            logger.info('Race finished by movement job', { raceId, winner });

            // Broadcast race finished event
            wsService.broadcastRaceFinished(raceId, winner, finalPositions);
        }
    }

    /**
     * Cleanup all movement jobs
     */
    cleanup(): void {
        for (const [raceId, intervalId] of this.intervals.entries()) {
            clearInterval(intervalId);
        }
        this.intervals.clear();
        this.activeRaces.clear();
        logger.info('Movement job cleanup completed');
    }
}

export const movementJob = new MovementJob();
