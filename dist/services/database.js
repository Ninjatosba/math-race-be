"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = exports.DatabaseService = void 0;
const logger_1 = __importDefault(require("../config/logger"));
class DatabaseService {
    async connect() {
        logger_1.default.info('Database service ready');
        // Add your database connection here
    }
    async disconnect() {
        logger_1.default.info('Database disconnected');
    }
}
exports.DatabaseService = DatabaseService;
exports.db = new DatabaseService();
//# sourceMappingURL=database.js.map