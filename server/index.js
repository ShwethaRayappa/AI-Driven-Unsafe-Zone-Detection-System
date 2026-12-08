const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// Routes
const authRoutes = require('./routes/auth');
const safetyRoutes = require('./routes/safety');
const sosRoutes = require('./routes/sos');

app.use('/api/auth', authRoutes);
app.use('/api/safety', safetyRoutes);
app.use('/api/sos', sosRoutes);

// Socket logic
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);
  
  socket.on('emergency_triggered', (data) => {
    console.log('EMERGENCY ALERT RECEIVED:', data);
    // Broadcast to all clients (or specifically configured emergency responders)
    io.emit('emergency_alert', data);
  });

  socket.on('location_update', (data) => {
    console.log('LOCATION UPDATE RECEIVED:', data);
    io.emit('location_updated', data);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});

// Database Connection
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/shesecure';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(err => console.error('MongoDB connection error:', err));
