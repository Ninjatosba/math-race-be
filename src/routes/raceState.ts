import { Router, Response } from 'express';
import { raceService } from '../services/raceService';
import { AuthenticatedRequest } from '../types';
import { authenticateToken, optionalAuth } from '../middleware/authMiddleware';
import logger from '../config/logger';

const router = Router();

/**
 * GET /raceState/:raceId
 * Get full race state (positions, speeds, puzzles, progress, etc.)
 * Optional authentication - some info available to everyone, detailed info for participants
 */
router.get('/raceState/:raceId', optionalAuth, (req: AuthenticatedRequest, res: Response): void => {
    try {
        const { raceId } = req.params;

        if (!raceId) {
            res.status(400).json({
                success: false,
                error: 'Race ID is required'
            });
            return;
        }

        const raceState = raceService.getRaceState(raceId);

        if (!raceState) {
            res.status(404).json({
                success: false,
                error: 'Race not found'
            });
            return;
        }

        const { race, timeRemaining, isFinished, positions } = raceState;

        // Check if user is participant (if authenticated)
        const isParticipant = req.user ?
            race.participants.some(p => p.address === req.user!.address) : false;

        // Basic info available to everyone
        const basicRaceInfo = {
            id: race.id,
            status: race.status,
            participantCount: race.participants.length,
            raceLength: race.raceLength,
            isGhostRace: race.isGhostRace,
            isFinished,
            winner: race.winner,
            startTime: race.startTime,
            endTime: race.endTime,
            timeRemaining
        };

        // Public participant info (addresses and positions only)
        const publicParticipants = race.participants.map(p => ({
            address: p.address,
            position: Math.round(p.position * 100) / 100, // Round to 2 decimal places
            puzzlesSolved: p.puzzlesSolved,
            // Only show speed and detailed info to participants
            ...(isParticipant && {
                speed: Math.round(p.speed * 100) / 100,
                baseSpeed: p.baseSpeed
            })
        }));

        // Current puzzle info (only for participants in active races)
        let currentPuzzleInfo = null;
        if (isParticipant && race.status === 'started' && race.currentPuzzle) {
            currentPuzzleInfo = {
                id: race.currentPuzzle.id,
                challenge: race.currentPuzzle.challenge,
                difficulty: race.currentPuzzle.difficulty,
                difficultyLevel: race.currentPuzzle.difficultyLevel,
                expectedTime: race.currentPuzzle.expectedTime,
                description: `Find two prime factors of: ${race.currentPuzzle.challenge}`
            };
        }

        // Race progress calculation
        const raceProgress = race.participants.map(p => {
            const progressPercentage = Math.min(
                Math.round((p.position / race.raceLength) * 100),
                100
            );
            return {
                address: p.address,
                progressPercentage,
                position: Math.round(p.position * 100) / 100
            };
        }).sort((a, b) => b.progressPercentage - a.progressPercentage);

        logger.info('Race state requested', {
            raceId,
            userAddress: req.user?.address || 'anonymous',
            isParticipant,
            raceStatus: race.status
        });

        const responseData = {
            success: true,
            race: basicRaceInfo,
            participants: publicParticipants,
            progress: raceProgress,
            positions,
            ...(currentPuzzleInfo && { currentPuzzle: currentPuzzleInfo }),
            ...(isParticipant && {
                detailedInfo: {
                    yourAddress: req.user!.address,
                    yourProgress: raceProgress.find(p => p.address === req.user!.address),
                    yourParticipant: publicParticipants.find(p => p.address === req.user!.address)
                }
            }),
            ...(race.isGhostRace && race.ghostTime && {
                ghostInfo: {
                    ghostTime: race.ghostTime,
                    ghostTimeFormatted: `${Math.floor(race.ghostTime / 60)}:${Math.round(race.ghostTime % 60).toString().padStart(2, '0')}`
                }
            })
        };

        res.status(200).json(responseData);

    } catch (error) {
        logger.error('Get race state error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

/**
 * GET /leaderboard/:raceId
 * Get race leaderboard (public)
 */
router.get('/leaderboard/:raceId', (req: AuthenticatedRequest, res: Response): void => {
    try {
        const { raceId } = req.params;

        const race = raceService.getRace(raceId);

        if (!race) {
            res.status(404).json({
                success: false,
                error: 'Race not found'
            });
            return;
        }

        // Create leaderboard sorted by position
        const leaderboard = race.participants
            .map(p => ({
                address: p.address,
                position: Math.round(p.position * 100) / 100,
                puzzlesSolved: p.puzzlesSolved,
                progressPercentage: Math.min(
                    Math.round((p.position / race.raceLength) * 100),
                    100
                ),
                isFinished: p.position >= race.raceLength
            }))
            .sort((a, b) => b.position - a.position);

        res.status(200).json({
            success: true,
            raceId,
            raceStatus: race.status,
            leaderboard,
            winner: race.winner,
            raceLength: race.raceLength,
            totalParticipants: race.participants.length
        });

    } catch (error) {
        logger.error('Get leaderboard error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

/**
 * GET /raceStats/:raceId
 * Get detailed race statistics (for participants only)
 */
router.get('/raceStats/:raceId', authenticateToken, (req: AuthenticatedRequest, res: Response): void => {
    try {
        if (!req.user) {
            res.status(401).json({
                success: false,
                error: 'Authentication required'
            });
            return;
        }

        const { raceId } = req.params;
        const race = raceService.getRace(raceId);

        if (!race) {
            res.status(404).json({
                success: false,
                error: 'Race not found'
            });
            return;
        }

        // Check if user is participant
        const participant = race.participants.find(p => p.address === req.user!.address);
        if (!participant) {
            res.status(403).json({
                success: false,
                error: 'You are not a participant in this race'
            });
            return;
        }

        // Calculate detailed statistics
        const raceStats = {
            raceInfo: {
                id: race.id,
                status: race.status,
                startTime: race.startTime,
                endTime: race.endTime,
                isGhostRace: race.isGhostRace
            },
            yourStats: {
                address: participant.address,
                currentPosition: Math.round(participant.position * 100) / 100,
                progressPercentage: Math.min(
                    Math.round((participant.position / race.raceLength) * 100),
                    100
                ),
                currentSpeed: Math.round(participant.speed * 100) / 100,
                baseSpeed: participant.baseSpeed,
                speedBoost: Math.round((participant.speed - participant.baseSpeed) * 100) / 100,
                puzzlesSolved: participant.puzzlesSolved
            },
            competitorStats: race.participants
                .filter(p => p.address !== req.user!.address)
                .map(p => ({
                    address: p.address,
                    position: Math.round(p.position * 100) / 100,
                    puzzlesSolved: p.puzzlesSolved,
                    progressPercentage: Math.min(
                        Math.round((p.position / race.raceLength) * 100),
                        100
                    )
                }))
        };

        res.status(200).json({
            success: true,
            ...raceStats
        });

    } catch (error) {
        logger.error('Get race stats error', { error });
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

export default router;
