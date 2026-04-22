const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const pool = require('./config/db');
const authRoutes = require('./routes/auth');
const commentRoutes = require('./routes/comments');
const placeRoutes = require('./routes/places');
const postRoutes = require('./routes/posts');
const userRoutes = require('./routes/users');
const { bootstrapDatabase } = require('./utils/bootstrap');
const getDatabaseErrorMessage = require('./utils/dbError');

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('Origem nao permitida pelo CORS.'));
    },
  })
);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve static files from the React app build directory
app.use(express.static(path.join(__dirname, '../build')));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ message: 'API Orbis online.' });
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Falha na conexao com o banco.',
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/places', placeRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);

// Catch all handler: send back React's index.html file for any non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../build/index.html'));
});

app.use((error, _req, res, _next) => {
  return res.status(400).json({
    message: error.message || 'Erro ao processar a requisicao.',
  });
});

async function startServer() {
  try {
    await bootstrapDatabase();

    app.listen(PORT, () => {
      console.log(`Servidor Orbis rodando na porta ${PORT}`);
    });
  } catch (error) {
    console.error(getDatabaseErrorMessage(error) || error.message);
    process.exit(1);
  }
}

startServer();
