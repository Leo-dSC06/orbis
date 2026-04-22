import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import Avatar from './Avatar';
import ButtonLabel from './ButtonLabel';
import CommentThread from './CommentThread';
import Icon from './Icon';
import PostGallery from './PostGallery';

function PostCard({
  post,
  isOwner = false,
  onEdit,
  onDelete,
  onPostUpdated,
  expanded = false,
}) {
  const { token, user } = useAuth();
  const [currentPost, setCurrentPost] = useState(post);
  const [commentText, setCommentText] = useState('');
  const [showComments, setShowComments] = useState(expanded);
  const [error, setError] = useState('');

  const postImages = useMemo(() => {
    if (currentPost.images?.length) {
      return currentPost.images;
    }

    return currentPost.imageUrl ? [{ id: `fallback-${currentPost.id}`, url: currentPost.imageUrl }] : [];
  }, [currentPost]);

  useEffect(() => {
    setCurrentPost(post);
  }, [post]);

  useEffect(() => {
    setShowComments(expanded);
  }, [expanded, currentPost.id]);

  function syncPost(nextPost) {
    setCurrentPost(nextPost);
    if (onPostUpdated) {
      onPostUpdated(nextPost);
    }
  }

  async function handleToggleLike() {
    if (!user) {
      setError('Entre na sua conta para curtir posts.');
      return;
    }

    setError('');

    try {
      const nextPost = await apiRequest(`/api/posts/${currentPost.id}/like`, {
        method: currentPost.isLiked ? 'DELETE' : 'POST',
        token,
      });
      syncPost(nextPost);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleSubmitComment(event) {
    event.preventDefault();

    if (!user) {
      setError('Entre na sua conta para comentar.');
      return;
    }

    if (!commentText.trim()) {
      return;
    }

    setError('');

    try {
      const nextPost = await apiRequest(`/api/posts/${currentPost.id}/comments`, {
        method: 'POST',
        token,
        body: { content: commentText },
      });
      syncPost(nextPost);
      setCommentText('');
      setShowComments(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleReply(parentCommentId, content) {
    try {
      const nextPost = await apiRequest(`/api/posts/${currentPost.id}/comments`, {
        method: 'POST',
        token,
        body: { content, parentCommentId },
      });
      syncPost(nextPost);
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    }
  }

  async function handleToggleCommentLike(comment) {
    if (!user) {
      setError('Entre na sua conta para curtir comentarios.');
      return;
    }

    try {
      const nextPost = await apiRequest(`/api/posts/${currentPost.id}/comments/${comment.id}/like`, {
        method: comment.isLiked ? 'DELETE' : 'POST',
        token,
      });
      syncPost(nextPost);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <>
      <article className="post-card post-card--feed">
        <div className="post-card__header">
          <div className="post-card__author">
            <Avatar user={currentPost.author} />
            <div>
              <strong>{currentPost.author.displayName}</strong>
              <p>{currentPost.author.email}</p>
            </div>
          </div>
          <span className="post-card__date">{new Date(currentPost.createdAt).toLocaleDateString('pt-BR')}</span>
        </div>

        <PostGallery images={postImages} title={currentPost.placeName} compact={!expanded} />

        <div className="post-card__body">
          <div className="post-card__top">
            <div>
              <h3>{currentPost.placeName}</h3>
              <p className="post-card__meta">Nota {currentPost.rating}/5</p>
            </div>
            {!expanded && (
              <Link className="post-card__link" to={`/posts/${currentPost.id}`}>
                Ver review completa
              </Link>
            )}
          </div>

          <p className="post-card__description">{currentPost.description}</p>

          <div className="post-card__stats">
            <span>{currentPost.likeCount} curtidas</span>
            <span>{currentPost.commentCount} comentarios</span>
          </div>

          <div className="post-card__actions">
            <button
              type="button"
              className={`button button--ghost button--small ${currentPost.isLiked ? 'button--active' : ''}`}
              onClick={handleToggleLike}
            >
              <ButtonLabel
                icon={<Icon name="heart" className="button-icon" filled={currentPost.isLiked} />}
              >
                {currentPost.isLiked ? 'Descurtir' : 'Curtir'}
              </ButtonLabel>
            </button>
            <button
              type="button"
              className="button button--ghost button--small"
              onClick={() => setShowComments((current) => !current)}
            >
              <ButtonLabel icon={<Icon name="comment" className="button-icon" />}>
                {showComments ? 'Ocultar comentarios' : expanded ? 'Comentarios' : 'Abrir comentarios'}
              </ButtonLabel>
            </button>
            <a
              className="button button--small"
              href={currentPost.googleMapsUrl || `https://www.google.com/maps?q=${currentPost.lat},${currentPost.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              <ButtonLabel icon={<Icon name="map" className="button-icon" />}>Abrir no Google Maps</ButtonLabel>
            </a>
            {isOwner && (
              <>
                <button type="button" className="button button--ghost button--small" onClick={onEdit}>
                  <ButtonLabel icon={<Icon name="edit" className="button-icon" />}>Editar</ButtonLabel>
                </button>
                <button type="button" className="button button--danger button--small" onClick={onDelete}>
                  <ButtonLabel icon={<Icon name="trash" className="button-icon" />}>Deletar</ButtonLabel>
                </button>
              </>
            )}
          </div>

          {error && <p className="error-text error-text--compact">{error}</p>}

          {(expanded || showComments) && (
            <form className="comment-form" onSubmit={handleSubmitComment}>
              <textarea
                rows="3"
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                placeholder={user ? 'Escreva um comentario...' : 'Entre para comentar'}
                disabled={!user}
              />
              <button className="button button--small" type="submit" disabled={!user}>
                <ButtonLabel icon={<Icon name="send" className="button-icon" />}>Comentar</ButtonLabel>
              </button>
            </form>
          )}

          {showComments && (
            <CommentThread
              comments={currentPost.comments || []}
              onToggleLike={handleToggleCommentLike}
              onReply={handleReply}
            />
          )}
        </div>
      </article>
    </>
  );
}

export default PostCard;
