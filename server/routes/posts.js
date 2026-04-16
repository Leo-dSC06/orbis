const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const upload = require('../middleware/upload');
const getDatabaseErrorMessage = require('../utils/dbError');
const { normalizeStoredImagePath } = require('../utils/image');
const { getPosts } = require('../utils/posts');

const router = express.Router();

function parseExistingImageUrls(body) {
  const rawValue = body.existingImageUrls;

  if (!rawValue) {
    return body.existingImageUrl ? [body.existingImageUrl] : [];
  }

  try {
    const parsedValue = JSON.parse(rawValue);

    if (Array.isArray(parsedValue)) {
      return parsedValue.filter(Boolean);
    }
  } catch (error) {
    return body.existingImageUrl ? [body.existingImageUrl] : [];
  }

  return [];
}

function validatePostPayload(body, files, mode = 'create') {
  const { placeId, rating, description } = body;
  const existingImageUrls = parseExistingImageUrls(body);
  const hasUploadedFiles = Array.isArray(files) && files.length > 0;
  const hasExistingImages = existingImageUrls.length > 0;

  if (!placeId || !rating || !description) {
    return 'Preencha todos os campos do post.';
  }

  if (mode === 'create' && !hasUploadedFiles) {
    return 'Selecione pelo menos uma imagem do seu computador.';
  }

  if (mode === 'edit' && !hasUploadedFiles && !hasExistingImages) {
    return 'Selecione ao menos uma imagem para o post.';
  }

  if (Number(rating) < 1 || Number(rating) > 5) {
    return 'A nota deve estar entre 1 e 5.';
  }

  return null;
}

router.get('/', optionalAuth, async (req, res) => {
  try {
    const posts = await getPosts(req, { viewerId: req.user?.id || null });
    return res.json(posts);
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao buscar posts.',
    });
  }
});

router.get('/mine', authMiddleware, async (req, res) => {
  try {
    const posts = await getPosts(req, {
      onlyUserId: req.user.id,
      viewerId: req.user.id,
    });
    return res.json(posts);
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao buscar posts do usuario.',
    });
  }
});

router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const posts = await getPosts(req, {
      postId: req.params.id,
      viewerId: req.user?.id || null,
    });

    if (!posts.length) {
      return res.status(404).json({ message: 'Post nao encontrado.' });
    }

    return res.json(posts[0]);
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao buscar post.',
    });
  }
});

router.post('/', authMiddleware, upload.array('images', 8), async (req, res) => {
  const validationError = validatePostPayload(req.body, req.files, 'create');

  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const { placeId, rating, description } = req.body;
  const uploadedImages = (req.files || []).map((file, index) => ({
    imageUrl: `/uploads/${file.filename}`,
    sortOrder: index,
  }));

  try {
    const [places] = await pool.query('SELECT id FROM places WHERE id = ?', [placeId]);

    if (!places.length) {
      return res.status(404).json({ message: 'Local nao encontrado.' });
    }

    const [result] = await pool.query(
      `INSERT INTO posts (placeId, rating, description, imageUrl, userId)
      VALUES (?, ?, ?, ?, ?)`,
      [Number(placeId), Number(rating), description, uploadedImages[0].imageUrl, req.user.id]
    );

    if (uploadedImages.length) {
      await pool.query(
        `INSERT INTO post_images (postId, imageUrl, sortOrder)
        VALUES ?`,
        [uploadedImages.map((image) => [result.insertId, image.imageUrl, image.sortOrder])]
      );
    }

    const posts = await getPosts(req, { postId: result.insertId, viewerId: req.user.id });
    return res.status(201).json(posts[0]);
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao criar post.',
    });
  }
});

router.put('/:id', authMiddleware, upload.array('images', 8), async (req, res) => {
  const validationError = validatePostPayload(req.body, req.files, 'edit');

  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const { placeId, rating, description } = req.body;
  const existingImageUrls = parseExistingImageUrls(req.body)
    .map((imageUrl) => normalizeStoredImagePath(imageUrl))
    .filter(Boolean);
  const uploadedImages = (req.files || []).map((file) => `/uploads/${file.filename}`);
  const finalImages = uploadedImages.length ? uploadedImages : existingImageUrls;

  try {
    const [posts] = await pool.query('SELECT id, userId FROM posts WHERE id = ?', [req.params.id]);

    if (!posts.length) {
      return res.status(404).json({ message: 'Post nao encontrado.' });
    }

    if (posts[0].userId !== req.user.id) {
      return res.status(403).json({ message: 'Voce nao pode editar este post.' });
    }

    await pool.query(
      `UPDATE posts
      SET placeId = ?, rating = ?, description = ?, imageUrl = ?
      WHERE id = ?`,
      [
        Number(placeId),
        Number(rating),
        description,
        finalImages[0],
        req.params.id,
      ]
    );

    await pool.query('DELETE FROM post_images WHERE postId = ?', [req.params.id]);

    if (finalImages.length) {
      await pool.query(
        `INSERT INTO post_images (postId, imageUrl, sortOrder)
        VALUES ?`,
        [finalImages.map((imageUrl, index) => [req.params.id, imageUrl, index])]
      );
    }

    const updatedPosts = await getPosts(req, { postId: req.params.id, viewerId: req.user.id });
    return res.json(updatedPosts[0]);
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao atualizar post.',
    });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const [posts] = await pool.query('SELECT id, userId FROM posts WHERE id = ?', [req.params.id]);

    if (!posts.length) {
      return res.status(404).json({ message: 'Post nao encontrado.' });
    }

    if (posts[0].userId !== req.user.id) {
      return res.status(403).json({ message: 'Voce nao pode deletar este post.' });
    }

    await pool.query('DELETE FROM posts WHERE id = ?', [req.params.id]);
    return res.json({ message: 'Post removido com sucesso.' });
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao deletar post.',
    });
  }
});

router.post('/:id/like', authMiddleware, async (req, res) => {
  try {
    const [posts] = await pool.query('SELECT id FROM posts WHERE id = ?', [req.params.id]);

    if (!posts.length) {
      return res.status(404).json({ message: 'Post nao encontrado.' });
    }

    await pool.query('INSERT IGNORE INTO post_likes (postId, userId) VALUES (?, ?)', [
      req.params.id,
      req.user.id,
    ]);

    const updatedPosts = await getPosts(req, { postId: req.params.id, viewerId: req.user.id });
    return res.json(updatedPosts[0]);
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao curtir post.',
    });
  }
});

router.delete('/:id/like', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM post_likes WHERE postId = ? AND userId = ?', [
      req.params.id,
      req.user.id,
    ]);

    const updatedPosts = await getPosts(req, { postId: req.params.id, viewerId: req.user.id });
    return res.json(updatedPosts[0]);
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao remover curtida.',
    });
  }
});

router.post('/:id/comments', authMiddleware, async (req, res) => {
  const { content, parentCommentId = null } = req.body;

  if (!content || !content.trim()) {
    return res.status(400).json({ message: 'Escreva um comentario.' });
  }

  try {
    const [posts] = await pool.query('SELECT id FROM posts WHERE id = ?', [req.params.id]);

    if (!posts.length) {
      return res.status(404).json({ message: 'Post nao encontrado.' });
    }

    if (parentCommentId) {
      const [parents] = await pool.query(
        'SELECT id, postId FROM comments WHERE id = ?',
        [parentCommentId]
      );

      if (!parents.length || Number(parents[0].postId) !== Number(req.params.id)) {
        return res.status(400).json({ message: 'Comentario pai invalido.' });
      }
    }

    await pool.query(
      `INSERT INTO comments (postId, userId, parentCommentId, content)
      VALUES (?, ?, ?, ?)`,
      [req.params.id, req.user.id, parentCommentId || null, content.trim()]
    );

    const updatedPosts = await getPosts(req, { postId: req.params.id, viewerId: req.user.id });
    return res.status(201).json(updatedPosts[0]);
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao comentar no post.',
    });
  }
});

module.exports = router;
