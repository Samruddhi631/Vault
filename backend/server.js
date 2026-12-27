const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const app =require('./src/app');
const connectDB = require('./src/db/db');
const initSocketServer = require('./src/sockets/socket.server');
const httpServer=require('http').createServer(app);

connectDB();

initSocketServer(httpServer);

const port = process.env.PORT || 3000;

httpServer.listen(port, '0.0.0.0',()=>{
    console.log(`Server is running on port ${port}`);
})

