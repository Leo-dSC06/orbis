import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import ButtonLabel from './ButtonLabel';
import Icon from './Icon';

function CommentItem({ comment, onToggleLike, onReply }) {
  const { user } = useAuth();
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState('');

  async function handleReplySubmit(event) {
    event.preventDefault();

    if (!replyText.trim()) {
      return;
    }

    const success = await onReply(comment.id, replyText);

    if (success) {
      setReplyText('');
      setReplying(false);
    }
  }

  return (
    <div className="comment-item">
      <div className="comment-item__header">
        <Avatar user={comment.author} size="small" />
        <div>
          <strong>{comment.author.displayName}</strong>
          <span>{new Date(comment.createdAt).toLocaleDateString('pt-BR')}</span>
        </div>
      </div>

      <p>{comment.content}</p>

      <div className="comment-item__actions">
        <button
          type="button"
          className={`text-button ${comment.isLiked ? 'text-button--active' : ''}`}
          onClick={() => onToggleLike(comment)}
        >
          <ButtonLabel
            icon={<Icon name="heart" className="button-icon button-icon--inline" filled={comment.isLiked} />}
            count={comment.likeCount}
          >
            {comment.isLiked ? 'Descurtir' : 'Curtir'}
          </ButtonLabel>
        </button>
        {user && (
          <button type="button" className="text-button" onClick={() => setReplying((current) => !current)}>
            <ButtonLabel icon={<Icon name="reply" className="button-icon button-icon--inline" />}>
              Responder
            </ButtonLabel>
          </button>
        )}
      </div>

      {replying && (
        <form className="comment-form comment-form--inline" onSubmit={handleReplySubmit}>
          <textarea
            rows="2"
            value={replyText}
            onChange={(event) => setReplyText(event.target.value)}
            placeholder="Escreva sua resposta"
          />
          <button className="button button--small" type="submit">
            <ButtonLabel icon={<Icon name="send" className="button-icon" />}>Enviar resposta</ButtonLabel>
          </button>
        </form>
      )}

      {comment.replies?.length > 0 && (
        <div className="comment-replies">
          {comment.replies.map((reply) => (
            <CommentItem key={reply.id} comment={reply} onToggleLike={onToggleLike} onReply={onReply} />
          ))}
        </div>
      )}
    </div>
  );
}

function CommentThread({ comments, onToggleLike, onReply }) {
  return (
    <div className="comment-thread">
      {comments.map((comment) => (
        <CommentItem key={comment.id} comment={comment} onToggleLike={onToggleLike} onReply={onReply} />
      ))}
    </div>
  );
}

export default CommentThread;
