import express from 'express';
import dbConnect from './config/db';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes';
import cors from 'cors';

dotenv.config();

const app : express.Application = express();
const port: number = 3000;

app.use(cors());
app.use(express.json());
app.use('/auth', authRoutes);

dbConnect();



app.get('/', (req : express.Request, res : express.Response) => {
  res.send('App is running');
});




export default app;
