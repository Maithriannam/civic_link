const app = require('./app');
const connectDB = require('./config/db');
const env = require('./config/env');

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB');
    app.listen(env.PORT, () => {
      console.log(`GramaConnect API server running on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
