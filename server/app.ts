import express from 'express';
import dbConnect from './config/db';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes';
import aiRoutes from './routes/ai.routes';
import taskRoutes from './routes/task.routes';
import dashboardRoutes from './routes/dashboard.routes';
import meetingRoutes from './routes/meeting.routes';
import cors from 'cors';

dotenv.config();

const app : express.Application = express();
const port: number = 3000;
dbConnect();

app.use(cors());
app.use(express.json());
app.use('/auth', authRoutes);
app.use('/ai', aiRoutes);
app.use('/tasks', taskRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/meetings', meetingRoutes);




app.get('/', (req : express.Request, res : express.Response) => {
  res.send('App is running');
});




export default app;
