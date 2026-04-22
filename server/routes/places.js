const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');
const getDatabaseErrorMessage = require('../utils/dbError');
const { parseGoogleMapsUrl } = require('../utils/maps');

const router = express.Router();

router.get('/', async (req, res) => {
  const searchTerm = req.query.search ? `%${req.query.search}%` : '%';

  try {
    const [places] = await pool.query(
      `SELECT id, name, lat, lng, googleMapsUrl, createdAt
      FROM places
      WHERE name LIKE ?
      ORDER BY name ASC`,
      [searchTerm]
    );

    return res.json(places);
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao buscar locais.',
    });
  }
});

router.post('/', authMiddleware, async (req, res) => {
  const { name, googleMapsUrl } = req.body;
  const coordinates = parseGoogleMapsUrl(googleMapsUrl);

  if (!name || !googleMapsUrl) {
    return res.status(400).json({ message: 'Nome do local e link do Google Maps sao obrigatorios.' });
  }

  if (!coordinates) {
    return res.status(400).json({
      message: 'Nao foi possivel extrair as coordenadas do link do Google Maps.',
    });
  }

  try {
    const [existingPlaces] = await pool.query('SELECT id, name, lat, lng, googleMapsUrl, createdAt FROM places WHERE name = ?', [name]);

    if (existingPlaces.length > 0) {
      return res.status(409).json({ message: 'Ja existe um local cadastrado com esse nome.' });
    }

    const [result] = await pool.query(
      'INSERT INTO places (name, lat, lng, googleMapsUrl) VALUES (?, ?, ?, ?)',
      [name, coordinates.lat, coordinates.lng, googleMapsUrl]
    );

    const [places] = await pool.query(
      'SELECT id, name, lat, lng, googleMapsUrl, createdAt FROM places WHERE id = ?',
      [result.insertId]
    );

    return res.status(201).json(places[0]);
  } catch (error) {
    return res.status(500).json({
      message: getDatabaseErrorMessage(error) || 'Erro ao cadastrar local.',
    });
  }
});

module.exports = router;
