import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PostCard from '../components/PostCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

function PostDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { token, user } = useAuth();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadPost() {
      try {
        const data = await apiRequest(`/api/posts/${id}`, {
          token,
        });
        setPost(data);
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setLoading(false);
      }
    }

    loadPost();
  }, [id, token]);

  async function handleDelete(postId) {
    const confirmed = window.confirm('Deseja realmente deletar este post?');

    if (!confirmed) {
      return;
    }

    try {
      await apiRequest(`/api/posts/${postId}`, { method: 'DELETE', token });
      navigate('/profile');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (loading) {
    return <div className="page-state">Carregando review...</div>;
  }

  if (error) {
    return <div className="page-state error-text">{error}</div>;
  }

  if (!post) {
    return <div className="page-state">Review nao encontrada.</div>;
  }

  const isOwner = Boolean(user && user.id === post.author.id);

  return (
    <section className="page-stack">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Review</p>
          <h1>{post.placeName}</h1>
        </div>
        <Link to="/explore">Voltar para explorar</Link>
      </div>

      <PostCard
        post={post}
        expanded
        isOwner={isOwner}
        onEdit={() => navigate(`/posts/${post.id}/edit`)}
        onDelete={() => handleDelete(post.id)}
        onPostUpdated={setPost}
      />
    </section>
  );
}

export default PostDetailPage;
