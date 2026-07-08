import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { Database } from './services/db';

const PORT = process.env.PORT || 5000;

// Initialize the database before starting the server
const startServer = async () => {
  try {
    await Database.init();
    app.listen(PORT, () => {
      console.log(`☀️  Sunshine's Todo Backend running on port ${PORT}`);
      console.log(`🔗 Health check available at http://localhost:${PORT}/health`);
    });
  } catch (err) {
    console.error('❌ Critical database initialization error:', err);
    process.exit(1);
  }
};

startServer();

