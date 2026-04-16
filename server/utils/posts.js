const pool = require('../config/db');
const { buildFileUrl } = require('./image');
const { formatUser } = require('./users');

function formatComment(req, comment, replies = []) {
  return {
    id: comment.id,
    postId: comment.postId,
    parentCommentId: comment.parentCommentId,
    content: comment.content,
    createdAt: comment.createdAt,
    likeCount: Number(comment.likeCount || 0),
    isLiked: Boolean(comment.isLiked),
    author: formatUser(req, {
      id: comment.userId,
      email: comment.userEmail,
      displayName: comment.userDisplayName,
      bio: comment.userBio,
      avatarUrl: comment.userAvatarUrl,
      createdAt: comment.userCreatedAt,
    }),
    replies,
  };
}

function buildCommentTree(req, comments) {
  const commentMap = new Map();

  comments.forEach((comment) => {
    commentMap.set(comment.id, formatComment(req, comment, []));
  });

  const roots = [];

  comments.forEach((comment) => {
    const current = commentMap.get(comment.id);

    if (comment.parentCommentId) {
      const parent = commentMap.get(comment.parentCommentId);

      if (parent) {
        parent.replies.push(current);
      } else {
        roots.push(current);
      }
    } else {
      roots.push(current);
    }
  });

  return roots;
}

function formatPost(req, post, comments = []) {
  const images = post.images || [];

  return {
    id: post.id,
    placeId: post.placeId,
    placeName: post.placeName,
    lat: Number(post.lat),
    lng: Number(post.lng),
    googleMapsUrl: post.googleMapsUrl,
    rating: Number(post.rating),
    description: post.description,
    imageUrl: buildFileUrl(req, post.imageUrl),
    images: images.map((image) => ({
      id: image.id,
      url: buildFileUrl(req, image.imageUrl),
      sortOrder: Number(image.sortOrder || 0),
    })),
    createdAt: post.createdAt,
    likeCount: Number(post.likeCount || 0),
    commentCount: Number(post.commentCount || comments.length || 0),
    isLiked: Boolean(post.isLiked),
    author: formatUser(req, {
      id: post.userId,
      email: post.userEmail,
      displayName: post.userDisplayName,
      bio: post.userBio,
      avatarUrl: post.userAvatarUrl,
      createdAt: post.userCreatedAt,
    }),
    comments,
  };
}

async function loadCommentsForPosts(req, postIds, viewerId = null) {
  if (!postIds.length) {
    return new Map();
  }

  const placeholders = postIds.map(() => '?').join(', ');
  const params = [...postIds];
  const likeUserSql = viewerId ? 'MAX(CASE WHEN cl.userId = ? THEN 1 ELSE 0 END)' : '0';

  if (viewerId) {
    params.unshift(viewerId);
  }

  const [comments] = await pool.query(
    `SELECT
      comments.id,
      comments.postId,
      comments.userId,
      comments.parentCommentId,
      comments.content,
      comments.createdAt,
      users.email AS userEmail,
      users.displayName AS userDisplayName,
      users.bio AS userBio,
      users.avatarUrl AS userAvatarUrl,
      users.createdAt AS userCreatedAt,
      COUNT(DISTINCT cl.id) AS likeCount,
      ${likeUserSql} AS isLiked
    FROM comments
    INNER JOIN users ON users.id = comments.userId
    LEFT JOIN comment_likes cl ON cl.commentId = comments.id
    WHERE comments.postId IN (${placeholders})
    GROUP BY
      comments.id,
      comments.postId,
      comments.userId,
      comments.parentCommentId,
      comments.content,
      comments.createdAt,
      users.email,
      users.displayName,
      users.bio,
      users.avatarUrl,
      users.createdAt
    ORDER BY comments.createdAt ASC`,
    params
  );

  const grouped = new Map();

  comments.forEach((comment) => {
    const currentComments = grouped.get(comment.postId) || [];
    currentComments.push(comment);
    grouped.set(comment.postId, currentComments);
  });

  const commentTreeMap = new Map();
  postIds.forEach((postId) => {
    commentTreeMap.set(postId, buildCommentTree(req, grouped.get(postId) || []));
  });

  return commentTreeMap;
}

async function getPosts(req, options = {}) {
  const {
    onlyUserId = null,
    postId = null,
    viewerId = null,
  } = options;

  const whereClauses = [];
  const params = [];
  const likeUserSql = viewerId ? 'MAX(CASE WHEN pl.userId = ? THEN 1 ELSE 0 END)' : '0';

  if (viewerId) {
    params.push(viewerId);
  }

  if (onlyUserId) {
    whereClauses.push('posts.userId = ?');
    params.push(onlyUserId);
  }

  if (postId) {
    whereClauses.push('posts.id = ?');
    params.push(postId);
  }

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [posts] = await pool.query(
    `SELECT
      posts.id,
      posts.placeId,
      places.name AS placeName,
      places.lat,
      places.lng,
      places.googleMapsUrl,
      posts.rating,
      posts.description,
      posts.imageUrl,
      posts.userId,
      posts.createdAt,
      users.email AS userEmail,
      users.displayName AS userDisplayName,
      users.bio AS userBio,
      users.avatarUrl AS userAvatarUrl,
      users.createdAt AS userCreatedAt,
      COUNT(DISTINCT pl.id) AS likeCount,
      COUNT(DISTINCT comments.id) AS commentCount,
      ${likeUserSql} AS isLiked
    FROM posts
    INNER JOIN users ON users.id = posts.userId
    INNER JOIN places ON places.id = posts.placeId
    LEFT JOIN post_likes pl ON pl.postId = posts.id
    LEFT JOIN comments ON comments.postId = posts.id
    ${whereSql}
    GROUP BY
      posts.id,
      posts.placeId,
      places.name,
      places.lat,
      places.lng,
      places.googleMapsUrl,
      posts.rating,
      posts.description,
      posts.imageUrl,
      posts.userId,
      posts.createdAt,
      users.email,
      users.displayName,
      users.bio,
      users.avatarUrl,
      users.createdAt
    ORDER BY posts.createdAt DESC`,
    params
  );

  const postIds = posts.map((post) => post.id);
  const imagesByPost = new Map();

  if (postIds.length) {
    const placeholders = postIds.map(() => '?').join(', ');
    const [images] = await pool.query(
      `SELECT id, postId, imageUrl, sortOrder
      FROM post_images
      WHERE postId IN (${placeholders})
      ORDER BY sortOrder ASC, id ASC`,
      postIds
    );

    images.forEach((image) => {
      const currentImages = imagesByPost.get(image.postId) || [];
      currentImages.push(image);
      imagesByPost.set(image.postId, currentImages);
    });
  }

  const commentsByPost = await loadCommentsForPosts(req, postIds, viewerId);

  return posts.map((post) =>
    formatPost(
      req,
      {
        ...post,
        images: imagesByPost.get(post.id) || (post.imageUrl ? [{ id: `legacy-${post.id}`, imageUrl: post.imageUrl, sortOrder: 0 }] : []),
      },
      commentsByPost.get(post.id) || []
    )
  );
}

module.exports = {
  getPosts,
};
