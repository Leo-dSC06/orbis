const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const getDatabaseErrorMessage = require('../utils/dbError');

const router = express.Router();
const { formatUser } = require('../utils/users');

function createToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET || 'orbis-secret',
    { expiresIn: '7d' }
  );
}

router.post('/register', async (req, res) => {
  const { email, password, displayName } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email e senha sao obrigatorios.' });
  }

  try {
    const [existingUsers] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);

    if (existingUsers.length > 0) {
      return res.status(409).json({ message: 'Email ja cadastrado.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const finalDisplayName = displayName?.trim() || email.split('@')[0];
    const [result] = await pool.query(
      'INSERT INTO users (email, password, displayName) VALUES (?, ?, ?)',
      [email, hashedPassword, finalDisplayName]
    );

    const [users] = await pool.query(
      'SELECT id, email, displayName, bio, avatarUrl, createdAt FROM users WHERE id = ?',
      [result.insertId]
    );
    const user = users[0];
    const token = createToken(user);

    return res.status(201).json({ token, user: formatUser(req, user) });
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao registrar usuario.',
    });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email e senha sao obrigatorios.' });
  }

  try {
    const [users] = await pool.query(
      'SELECT id, email, password, displayName, bio, avatarUrl, createdAt FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: 'Credenciais invalidas.' });
    }

    const user = users[0];
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.status(401).json({ message: 'Credenciais invalidas.' });
    }

    const token = createToken(user);

    return res.json({
      token,
      user: formatUser(req, user),
    });
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao fazer login.',
    });
  }
});

router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Acesso negado.' });
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'orbis-secret');
    const [users] = await pool.query(
      'SELECT id, email, displayName, bio, avatarUrl, createdAt FROM users WHERE id = ?',
      [decoded.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'Usuario nao encontrado.' });
    }

    return res.json({ user: formatUser(req, users[0]) });
  } catch (error) {
    return res.status(401).json({ message: 'Token invalido.' });
  }
});

module.exports = router;
