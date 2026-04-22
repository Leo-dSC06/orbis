import { useEffect, useState } from 'react';
import PostCard from '../components/PostCard';
import { apiRequest } from '../services/api';

function ExplorePage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadPosts() {
      try {
        const data = await apiRequest('/api/posts');
        setPosts(data);
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setLoading(false);
      }
    }

    loadPosts();
  }, []);

  function handlePostUpdated(updatedPost) {
    setPosts((current) => current.map((post) => (post.id === updatedPost.id ? updatedPost : post)));
  }

  if (loading) {
    return <div className="page-state">Carregando posts...</div>;
  }

  if (error) {
    return <div className="page-state error-text">{error}</div>;
  }

  return (
    <section className="page-stack">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Explorar</p>
          <h1>Encontre avaliacoes de locais reais perto ou longe de voce</h1>
        </div>
      </div>

      <div className="posts-grid">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} onPostUpdated={handlePostUpdated} />
        ))}
      </div>

      {posts.length === 0 && <div className="page-state">Nenhum post encontrado.</div>}
    </section>
  );
}

export default ExplorePage;
