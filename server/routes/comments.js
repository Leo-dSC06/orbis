const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');
const getDatabaseErrorMessage = require('../utils/dbError');
const { getPosts } = require('../utils/posts');

const router = express.Router();

router.post('/:id/like', authMiddleware, async (req, res) => {
  try {
    const [comments] = await pool.query('SELECT id, postId FROM comments WHERE id = ?', [req.params.id]);

    if (!comments.length) {
      return res.status(404).json({ message: 'Comentario nao encontrado.' });
    }

    await pool.query('INSERT IGNORE INTO comment_likes (commentId, userId) VALUES (?, ?)', [
      req.params.id,
      req.user.id,
    ]);

    const updatedPosts = await getPosts(req, {
      postId: comments[0].postId,
      viewerId: req.user.id,
    });

    return res.json(updatedPosts[0]);
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao curtir comentario.',
    });
  }
});

router.delete('/:id/like', authMiddleware, async (req, res) => {
  try {
    const [comments] = await pool.query('SELECT id, postId FROM comments WHERE id = ?', [req.params.id]);

    if (!comments.length) {
      return res.status(404).json({ message: 'Comentario nao encontrado.' });
    }

    await pool.query('DELETE FROM comment_likes WHERE commentId = ? AND userId = ?', [
      req.params.id,
      req.user.id,
    ]);

    const updatedPosts = await getPosts(req, {
      postId: comments[0].postId,
      viewerId: req.user.id,
    });

    return res.json(updatedPosts[0]);
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao remover curtida do comentario.',
    });
  }
});

module.exports = router;
