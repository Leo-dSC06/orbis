const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');
const getDatabaseErrorMessage = require('../utils/dbError');
const { normalizeStoredImagePath } = require('../utils/image');
const { formatUser } = require('../utils/users');

const router = express.Router();

router.put('/me', authMiddleware, upload.single('avatar'), async (req, res) => {
  const { displayName, bio, existingAvatarUrl } = req.body;

  if (!displayName || !displayName.trim()) {
    return res.status(400).json({ message: 'O nome de exibicao e obrigatorio.' });
  }

  try {
    const avatarUrl = req.file
      ? `/uploads/${req.file.filename}`
      : normalizeStoredImagePath(existingAvatarUrl) || null;

    await pool.query(
      `UPDATE users
      SET displayName = ?, bio = ?, avatarUrl = ?
      WHERE id = ?`,
      [displayName.trim(), bio?.trim() || '', avatarUrl, req.user.id]
    );

    const [users] = await pool.query(
      'SELECT id, email, displayName, bio, avatarUrl, createdAt FROM users WHERE id = ?',
      [req.user.id]
    );

    return res.json({ user: formatUser(req, users[0]) });
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao atualizar perfil.',
    });
  }
});

module.exports = router;
