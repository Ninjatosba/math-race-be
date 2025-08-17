"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeApp = exports.app = void 0;
const express_1 = __importDefault(require("express"));
const dotenv_1 = __importDefault(require("dotenv"));
const logger_1 = __importDefault(require("./config/logger"));
const requestLogger_1 = require("./middleware/requestLogger");
const database_1 = require("./services/database");
const api_1 = __importDefault(require("./routes/api"));
dotenv_1.default.config();
const app = (0, express_1.default)();
exports.app = app;
app.use(express_1.default.json());
app.use(requestLogger_1.requestLogger);
app.use('/api', api_1.default);
const initializeApp = async () => {
    await database_1.db.connect();
    logger_1.default.info('App initialized');
};
exports.initializeApp = initializeApp;
//# sourceMappingURL=app.js.map