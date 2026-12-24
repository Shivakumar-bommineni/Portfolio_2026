const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config();
const http = require('http');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./routes/authRoutes');
const superAdminRoutes = require('./routes/superAdminRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notesRoutes = require('./routes/notesRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const portfolioRoutes = require('./routes/portfolioRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const chatRoutes     = require('./routes/chatRoutes');
const learningRoutes = require('./routes/learningRoutes');
const todoRoutes     = require('./routes/todoRoutes');
const bookmarkRoutes = require('./routes/bookmarkRoutes');
const projectRoutes  = require('./routes/projectRoutes');
const contactRoutes  = require('./routes/contactRoutes');
const messageRoutes  = require('./routes/messageRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const { initSocket } = require('./services/socketService');
const { errorHandler } = require('./middleware/errorHandler');
const { activityLog } = require('./middleware/activityLog');

const app = express();
const server = http.createServer(app);

// Trust first proxy (required for secure cookies & HTTPS recognition on Render / Railway / Vercel)
app.set('trust proxy', 1);

// Initialize Socket.io on the shared HTTP server
initSocket(server);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'blob:'],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

const rawOrigins = [
  process.env.FRONTEND_URL,
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:5174',
].filter(Boolean);

const allowedOrigins = Array.from(
  new Set([
    ...rawOrigins,
    ...rawOrigins.map((u) => u.replace(/\/+$/, '')),
    ...rawOrigins.map((u) => `${u.replace(/\/+$/, '')}/`),
  ])
);

app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps, curl, or server-to-server)
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, '');
    if (allowedOrigins.some((o) => o.replace(/\/+$/, '') === normalized)) {
      return callback(null, true);
    }
    if (process.env.NODE_ENV === 'production') {
      return callback(new Error('Blocked by CORS policy'));
    }
    return callback(null, true); // permissive only for local development
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
}));

// Larger JSON bodies only for the routes that store documents (portfolio / resume) and chat
app.use(['/api/portfolio', '/api/resume'], express.json({ limit: '300kb' }));
app.use('/api/chat', express.json({ limit: '50kb' }));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(cookieParser(process.env.COOKIE_SECRET));

app.use(activityLog);

app.use('/api/auth', authRoutes);
app.use('/api/super-admin', superAdminRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/chat',      chatRoutes);
app.use('/api/learning',  learningRoutes);
app.use('/api/todos',     todoRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/projects',  projectRoutes);
app.use('/api/contact',   contactRoutes);
app.use('/api/messages',  messageRoutes);
app.use('/api/notifications', notificationRoutes);

app.get('/', (_, res) => res.json({
  message: 'Hi Dev! 👋 shivakumar_dev backend is running.',
  version: '1.0.0',
  status: 'ok',
  docs: '/api/auth',
}));

app.get('/health', (_, res) => res.json({ status: 'ok' }));

app.use((_, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  server.listen(PORT, () =>
    console.log(`🚀 Server + Socket.IO running on http://localhost:${PORT} [${process.env.NODE_ENV || 'development'}]`)
  );
}

module.exports = { app, server };
