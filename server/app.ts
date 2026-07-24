import express from 'express';
import dbConnect from './config/db';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes';
import aiRoutes from './routes/ai.routes';
import taskRoutes from './routes/task.routes';
import dashboardRoutes from './routes/dashboard.routes';
import meetingRoutes from './routes/meeting.routes';
import analyticsRoutes from './routes/analytics.routes';
import cors from 'cors';
import path from 'path';

dotenv.config();

const app : express.Application = express();
dbConnect();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/auth', authRoutes);
app.use('/ai', aiRoutes);
app.use('/tasks', taskRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/meetings', meetingRoutes);
app.use('/analytics', analyticsRoutes);

app.get('/', (req : express.Request, res : express.Response) => {
  res.send('App is running');
});

export default app;
