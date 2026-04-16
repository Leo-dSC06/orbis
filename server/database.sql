CREATE DATABASE IF NOT EXISTS orbis;
USE orbis;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS comment_likes;
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS post_likes;
DROP TABLE IF EXISTS post_images;
DROP TABLE IF EXISTS posts;
DROP TABLE IF EXISTS places;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  displayName VARCHAR(120) NOT NULL,
  bio TEXT NULL,
  avatarUrl TEXT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS places (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  lat DECIMAL(10, 7) NOT NULL,
  lng DECIMAL(10, 7) NOT NULL,
  googleMapsUrl TEXT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  placeId INT NOT NULL,
  rating INT NOT NULL,
  description TEXT NOT NULL,
  imageUrl TEXT NOT NULL,
  userId INT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_posts_place
    FOREIGN KEY (placeId) REFERENCES places(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_posts_user
    FOREIGN KEY (userId) REFERENCES users(id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS post_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  postId INT NOT NULL,
  imageUrl TEXT NOT NULL,
  sortOrder INT NOT NULL DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_post_images_post
    FOREIGN KEY (postId) REFERENCES posts(id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS post_likes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  postId INT NOT NULL,
  userId INT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_post_like (postId, userId),
  CONSTRAINT fk_post_likes_post
    FOREIGN KEY (postId) REFERENCES posts(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_post_likes_user
    FOREIGN KEY (userId) REFERENCES users(id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  postId INT NOT NULL,
  userId INT NOT NULL,
  parentCommentId INT NULL,
  content TEXT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comments_post
    FOREIGN KEY (postId) REFERENCES posts(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_comments_user
    FOREIGN KEY (userId) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_comments_parent
    FOREIGN KEY (parentCommentId) REFERENCES comments(id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS comment_likes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  commentId INT NOT NULL,
  userId INT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_comment_like (commentId, userId),
  CONSTRAINT fk_comment_likes_comment
    FOREIGN KEY (commentId) REFERENCES comments(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_comment_likes_user
    FOREIGN KEY (userId) REFERENCES users(id)
    ON DELETE CASCADE
);

INSERT INTO users (email, password, displayName, bio, avatarUrl) VALUES
  ('demo@orbis.com', '$2b$10$vEw0wHcwYjV4n7f6x7kGJeiA4U3mV0h08GvT4NQf6B4Wb4GQw9S5O', 'Luna Atlas', 'Colecionando paisagens e memorias em cada viagem.', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=500&q=80');

INSERT INTO places (name, lat, lng, googleMapsUrl) VALUES
  ('Torre Eiffel', 48.8583700, 2.2944810, 'https://www.google.com/maps/place/Torre+Eiffel/@48.8583701,2.2922926,17z'),
  ('Cristo Redentor', -22.9519160, -43.2104872, 'https://www.google.com/maps/place/Cristo+Redentor/@-22.951916,-43.2104872,17z'),
  ('Times Square', 40.7580000, -73.9855000, 'https://www.google.com/maps/place/Times+Square/@40.758,-73.9855,17z'),
  ('Coliseu', 41.8902100, 12.4922310, 'https://www.google.com/maps/place/Coliseu/@41.8902102,12.4922309,17z'),
  ('Santorini Oia', 36.4618190, 25.3753110, 'https://www.google.com/maps/place/Oia/@36.461819,25.375311,17z');

INSERT INTO posts (placeId, rating, description, imageUrl, userId) VALUES
  (1, 5, 'Ver Paris do alto da Torre Eiffel faz qualquer roteiro parecer cinema. Cheguei no fim da tarde e o por do sol fez tudo valer ainda mais.', 'https://images.unsplash.com/photo-1543349689-9a4d426bee8e?auto=format&fit=crop&w=1200&q=80', 1),
  (2, 4, 'O visual e incrivel e a trilha de acesso deixa a chegada ainda mais especial. Recomendo ir cedo para evitar muita fila.', 'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=1200&q=80', 1);

INSERT INTO post_images (postId, imageUrl, sortOrder) VALUES
  (1, 'https://images.unsplash.com/photo-1543349689-9a4d426bee8e?auto=format&fit=crop&w=1200&q=80', 0),
  (1, 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80', 1),
  (2, 'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=1200&q=80', 0),
  (2, 'https://images.unsplash.com/photo-1516306580123-e6e52b1b7b5f?auto=format&fit=crop&w=1200&q=80', 1);

INSERT INTO post_likes (postId, userId) VALUES
  (1, 1),
  (2, 1);

INSERT INTO comments (postId, userId, parentCommentId, content) VALUES
  (1, 1, NULL, 'Foi um dos meus lugares favoritos da viagem inteira.'),
  (1, 1, 1, 'Voltei a noite para ver a iluminacao e foi ainda melhor.'),
  (2, 1, NULL, 'A vista compensa demais o movimento.');

INSERT INTO comment_likes (commentId, userId) VALUES
  (1, 1),
  (3, 1);
