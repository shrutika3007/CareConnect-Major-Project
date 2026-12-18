require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');
const { serverConfig } = require('./config');
const { testConnection, initializeDatabase } = require('./database/connection-cpanel');

// Import routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const appointmentRoutes = require('./routes/appointments');
const patientRecordRoutes = require('./routes/patient-records');
const patientFileRoutes = require('./routes/patient-files');
const chatbotRoutes = require('./routes/chatbot');
const chatRoutes = require('./routes/chat');
const bloodBankRoutes = require('./routes/blood-bank');

const app = express();

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Session configuration
app.use(session({
    secret: serverConfig.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/patient-records', patientRecordRoutes);
app.use('/api/patient-files', patientFileRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/blood-bank', bloodBankRoutes);

// Serve HTML pages
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/signup', (req, res) => res.sendFile(path.join(__dirname, 'public', 'signup.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/patient-dashboard', (req, res) => res.sendFile(path.join(__dirname, 'public', 'patient-dashboard.html')));
app.get('/doctor-dashboard', (req, res) => res.sendFile(path.join(__dirname, 'public', 'doctor-dashboard.html')));

// Health check
app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'DrBot Server is running', timestamp: new Date().toISOString() });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});

// Initialize and start
const startServer = async () => {
    console.log('🔄 Testing database connection...');
    const dbConnected = await testConnection();
    if (!dbConnected) {
        console.error('❌ Database connection failed. Check .env credentials.');
        process.exit(1);
    }

    console.log('🔄 Initializing database tables...');
    await initializeDatabase();

    const PORT = process.env.PORT || serverConfig.port;
    const server = http.createServer(app);

    const io = new Server(server, {
        cors: { origin: '*', methods: ['GET', 'POST'] }
    });

    // WebSocket events
    io.on('connection', (socket) => {
        console.log('🔌 User connected:', socket.id);

        socket.on('join-room', ({ userId, role }) => {
            const room = `${role}-${userId}`;
            socket.join(room);
            console.log(`👤 User ${userId} (${role}) joined room: ${room}`);
        });

        socket.on('appointment-updated', ({ appointmentId, newStatus, doctorId, patientId }) => {
            if (doctorId) io.to(`doctor-${doctorId}`).emit('appointment-status-changed', { appointmentId, newStatus });
            if (patientId) io.to(`patient-${patientId}`).emit('appointment-status-changed', { appointmentId, newStatus });
        });

        socket.on('chatbot-connection-request', ({ doctorId, patientId, patientName }) => {
            io.to(`doctor-${doctorId}`).emit('chatbot-connection-request', {
                patientId, patientName,
                message: `${patientName} wants to chat with you.`,
                timestamp: new Date().toISOString()
            });
        });

        socket.on('chat-ended-by-patient', ({ doctorId, patientId }) => {
            io.to(`doctor-${doctorId}`).emit('chat-ended-by-patient', {
                patientId, message: 'Patient has ended the chat session.'
            });
        });

        socket.on('patient-connected-to-doctor', ({ doctorId, patientId, chatSessionId }) => {
            io.to(`doctor-${doctorId}`).emit('patient-connected-via-chatbot', {
                patientId, chatSessionId
            });
        });

        socket.on('disconnect', () => console.log('🔌 User disconnected:', socket.id));
    });

    app.set('io', io);

    server.listen(PORT, '0.0.0.0', () => {
        console.log('🚀 CareConnect Server Started!');
        console.log('=====================================');
        console.log(`📱 Running on port: ${PORT}`);
        console.log(`🌐 Domain: https://drbot.iotproject.pw`);
        console.log('📊 Admin Login: admin / 12345678');
        console.log('✅ Database connected');
        console.log('🔌 WebSocket ready');
        console.log('🤖 AI Chatbot enabled');
    });
};

process.on('SIGINT', () => { console.log('Shutting down...'); process.exit(0); });
process.on('SIGTERM', () => { console.log('Shutting down...'); process.exit(0); });

startServer().catch(err => {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
});
