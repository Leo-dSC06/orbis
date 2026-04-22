import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PostCard from '../components/PostCard';
import { apiRequest } from '../services/api';

function HomePage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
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

  const featuredPosts = posts.slice(0, 3);
  const recentPosts = posts.slice(0, 4);

  useEffect(() => {
    if (featuredPosts.length <= 1) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % featuredPosts.length);
    }, 3500);

    return () => window.clearInterval(intervalId);
  }, [featuredPosts.length]);

  function handlePostUpdated(updatedPost) {
    setPosts((current) => current.map((post) => (post.id === updatedPost.id ? updatedPost : post)));
  }

  return (
    <section className="page-stack">
      <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow">Avaliacoes de locais reais</p>
          <h1>Descubra, avalie e compare lugares a partir da experiencia de outras pessoas.</h1>
          <p className="muted">
            O Orbis funciona como um app de reviews para qualquer local cadastrado no Maps: cafes,
            parques, museus, restaurantes, bairros, lojas e muito mais.
          </p>
          <div className="hero__chips">
            <span className="hero__chip">Notas e comentarios</span>
            <span className="hero__chip">Locais do Maps</span>
            <span className="hero__chip">Fotos reais</span>
          </div>
          <div className="hero__actions">
            <Link className="button" to="/explore">
              Explorar locais
            </Link>
            <Link className="button button--ghost" to="/create">
              Avaliar um local
            </Link>
          </div>
        </div>

        <div className="carousel panel">
          {loading && <p>Carregando destaques...</p>}
          {!loading && error && <p className="error-text">{error}</p>}
          {!loading && featuredPosts.length === 0 && <p>Nenhum post publicado ainda.</p>}
          {!loading && !error && featuredPosts.length > 0 && (
            <>
              <img
                src={featuredPosts[activeIndex].images?.[0]?.url || featuredPosts[activeIndex].imageUrl}
                alt={featuredPosts[activeIndex].placeName}
              />
              <div className="carousel__content">
                <p className="eyebrow">Em destaque</p>
                <h2>{featuredPosts[activeIndex].placeName}</h2>
                <p>{featuredPosts[activeIndex].description}</p>
                <span>Nota {featuredPosts[activeIndex].rating}/5</span>
                <div className="carousel__actions">
                  <Link className="button button--small" to={`/posts/${featuredPosts[activeIndex].id}`}>
                    Ver review
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="page-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Avaliacoes recentes</p>
            <h2>Novas opinioes sobre locais cadastrados</h2>
          </div>
          <Link to="/explore">Ver tudo</Link>
        </div>

        {error && <div className="page-state error-text">{error}</div>}

        <div className="posts-grid">
          {!error &&
            recentPosts.map((post) => (
              <PostCard key={post.id} post={post} onPostUpdated={handlePostUpdated} />
            ))}
        </div>

        {!loading && !error && recentPosts.length === 0 && <div className="page-state">Ainda nao existem posts.</div>}
      </section>
    </section>
  );
}

export default HomePage;
