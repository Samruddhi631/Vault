const express = require('express');
const path = require('path');
const cookieParser =require('cookie-parser');

// Routes
const authRoutes =require('./routes/auth.routes');
const chatRoutes = require('./routes/chat.routes');
const cors =require('cors')
const app = express();

// Using Middlewares
app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin:'http://localhost:5173',
    credentials:true
}))

// Using Routes 
app.use('/api/auth',authRoutes);
app.use('/api/chat',chatRoutes);

const frontendPublic = path.resolve(__dirname, '../public');
app.use(express.static(frontendPublic));
app.get('/{*path}', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(frontendPublic, 'index.html'));
});

module.exports = app;
