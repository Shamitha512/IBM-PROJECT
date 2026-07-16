import app from './app';
import http from 'http';
import dotenv from 'dotenv';


dotenv.config();
const port: number = process.env.PORT ? parseInt(process.env.PORT) : 3000;

const server = http.createServer(app);

server.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});