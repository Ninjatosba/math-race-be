import express from 'express';
import dotenv from 'dotenv';
import logger from './config/logger';
import { requestLogger } from './middleware/requestLogger';
import { db } from './services/database';
import apiRoutes from './routes/api';

dotenv.config();

const app = express();

app.use(express.json());
app.use(requestLogger);
app.use('/api', apiRoutes);

const initializeApp = async () => {
    await db.connect();
    logger.info('App initialized');
};

export { app, initializeApp };