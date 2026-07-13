import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import tasksRouter from './routes/tasks';
import calendarRouter from './routes/calendar';
import journalRouter from './routes/journal';
import focusRouter from './routes/focus';
import jazzyRouter from './routes/jazzy';
import authRouter from './routes/auth';

const app = express();

// Trust proxy for reverse proxies (Render, Heroku, etc.)
app.set('trust proxy', 1);

// Security HTTP headers
app.use(helmet());

// Enable CORS for frontend development server (supports dynamic ports on localhost)
app.use(cors({
  origin: (origin, callback) => {
    const isLocalhost = !origin || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:');
    
    const cleanOrigin = origin ? origin.replace(/\/$/, '') : '';
    const cleanClientUrl = process.env.CLIENT_URL ? process.env.CLIENT_URL.replace(/\/$/, '') : '';
    const cleanClientOrigin = process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.replace(/\/$/, '') : '';
    
    if (isLocalhost || (cleanOrigin && (cleanOrigin === cleanClientUrl || cleanOrigin === cleanClientOrigin))) {
      callback(null, true);
    } else {
      console.warn(`CORS Rejected. Origin: "${origin}", CLIENT_URL: "${process.env.CLIENT_URL}", CLIENT_ORIGIN: "${process.env.CLIENT_ORIGIN}"`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// Development logging
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Body parsing
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// Rate limiting for production
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Elevated for local dev/testing
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again after 15 minutes.' }
});

// Apply rate limiter to API routes
app.use('/api', limiter);

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/events', calendarRouter);
app.use('/api/journal', journalRouter);
app.use('/api/focus', focusRouter);
app.use('/api/jazzy', jazzyRouter);

// Base / Healthcheck route
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req: Request, res: Response, next: NextFunction) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

export default app;
