import express from 'express';

const app : express.Application = express();
const port : number = 3000;



app.get('/', (req : express.Request, res : express.Response) => {
  res.send('App is running');
});




export default app;
