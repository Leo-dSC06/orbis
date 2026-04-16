const pool = require('../config/db');

async function ensurePostImagesTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS post_images (
      id INT AUTO_INCREMENT PRIMARY KEY,
      postId INT NOT NULL,
      imageUrl TEXT NOT NULL,
      sortOrder INT NOT NULL DEFAULT 0,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_post_images_post
        FOREIGN KEY (postId) REFERENCES posts(id)
        ON DELETE CASCADE
    )
  `);

  await pool.query(`
    INSERT INTO post_images (postId, imageUrl, sortOrder)
    SELECT posts.id, posts.imageUrl, 0
    FROM posts
    LEFT JOIN post_images ON post_images.postId = posts.id
    WHERE post_images.id IS NULL
      AND posts.imageUrl IS NOT NULL
      AND posts.imageUrl <> ''
  `);
}

async function bootstrapDatabase() {
  await ensurePostImagesTable();
}

module.exports = {
  bootstrapDatabase,
};
