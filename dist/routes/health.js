"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const logger_1 = __importDefault(require("../config/logger"));
const router = (0, express_1.Router)();
// Health check endpoint
router.get('/health', (req, res) => {
    logger_1.default.info('Health check requested');
    res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        service: 'math-puzzle-be',
        version: '1.0.0',
        uptime: process.uptime()
    });
});
// Ping-pong endpoint
router.get('/ping', (req, res) => {
    logger_1.default.info('Ping endpoint called');
    res.status(200).json({
        message: 'pong',
        timestamp: new Date().toISOString()
    });
});
exports.default = router;
//# sourceMappingURL=health.js.map