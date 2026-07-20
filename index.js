require('dotenv').config();
const express = require('express');
const topupRouter = require('./routes/topup');
const authRoutes = require('./routes/authRoute');
const gameRoutes = require('./routes/gameRoute');
const db = require('./config/db');

const app = express();
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Game top-up API is running' });
});

app.use('/api/topup', topupRouter);
app.use('/api/auth', authRoutes);
app.use('/api/game', gameRoutes);

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await db.init();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
