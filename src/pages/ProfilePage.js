import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { uploadImageToCloudinary } from '../services/cloudinary';

function ProfilePage() {
  const navigate = useNavigate();
  const { token, user, updateUser } = useAuth();
  const [posts, setPosts] = useState([]);
  const [profileData, setProfileData] = useState({
    displayName: user?.displayName || '',
    bio: user?.bio || '',
    avatarFile: null,
    avatarUrl: user?.avatarUrl || '',
  });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setProfileData({
      displayName: user?.displayName || '',
      bio: user?.bio || '',
      avatarFile: null,
      avatarUrl: user?.avatarUrl || '',
    });
  }, [user]);

  useEffect(() => {
    async function loadMyPosts() {
      try {
        const data = await apiRequest('/api/posts/mine', { token });
        setPosts(data);
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setLoading(false);
      }
    }

    loadMyPosts();
  }, [token]);

  function handlePostUpdated(updatedPost) {
    setPosts((current) => current.map((post) => (post.id === updatedPost.id ? updatedPost : post)));
  }

  async function handleDelete(postId) {
    const confirmed = window.confirm('Deseja realmente deletar este post?');

    if (!confirmed) {
      return;
    }

    try {
      await apiRequest(`/api/posts/${postId}`, { method: 'DELETE', token });
      setPosts((current) => current.filter((post) => post.id !== postId));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    setError('');
    setSavingProfile(true);

    try {
      const formData = new FormData();
      const uploadedAvatarUrl = profileData.avatarFile
        ? await uploadImageToCloudinary(profileData.avatarFile, 'orbis/avatars')
        : '';

      formData.append('displayName', profileData.displayName);
      formData.append('bio', profileData.bio);
      formData.append('avatarUrl', uploadedAvatarUrl || profileData.avatarUrl);

      const data = await apiRequest('/api/users/me', {
        method: 'PUT',
        body: formData,
        token,
      });

      updateUser(data.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingProfile(false);
    }
  }

  const totalLikes = posts.reduce((accumulator, post) => accumulator + (post.likeCount || 0), 0);

  return (
    <section className="page-stack">
      <section className="panel profile-summary profile-summary--expanded">
        <div className="profile-summary__identity">
          <Avatar user={user} size="large" />
          <div>
            <p className="eyebrow">Perfil</p>
            <h1>{user?.displayName}</h1>
            <p className="muted">{user?.bio || 'Conte quais tipos de locais voce mais gosta de avaliar.'}</p>
            <span className="profile-summary__email">{user?.email}</span>
          </div>
        </div>
        <div className="profile-summary__stats-grid">
          <div className="profile-summary__stats">
            <strong>{posts.length}</strong>
            <span>posts publicados</span>
          </div>
          <div className="profile-summary__stats">
            <strong>{totalLikes}</strong>
            <span>curtidas recebidas</span>
          </div>
        </div>
      </section>

      <form className="panel form-grid" onSubmit={handleProfileSubmit}>
        <div className="form-section">
          <div>
            <h2>Personalizar perfil</h2>
          </div>

          <label>
            Nome de exibicao
            <input
              value={profileData.displayName}
              onChange={(event) =>
                setProfileData((current) => ({ ...current, displayName: event.target.value }))
              }
              required
            />
          </label>

          <label>
            Bio
            <textarea
              rows="3"
              value={profileData.bio}
              onChange={(event) =>
                setProfileData((current) => ({ ...current, bio: event.target.value }))
              }
            />
          </label>

          <label>
            URL da foto de perfil
            <input
              type="url"
              value={profileData.avatarUrl}
              onChange={(event) =>
                setProfileData((current) => ({
                  ...current,
                  avatarUrl: event.target.value,
                }))
              }
              placeholder="https://..."
            />
          </label>

          <label>
            Ou envie um arquivo
            <input
              type="file"
              accept="image/*"
              onChange={(event) =>
                setProfileData((current) => ({
                  ...current,
                  avatarFile: event.target.files?.[0] || null,
                }))
              }
            />
          </label>

          <button className="button" type="submit" disabled={savingProfile}>
            {savingProfile ? 'Salvando perfil...' : 'Salvar perfil'}
          </button>
        </div>
      </form>

      {error && <p className="error-text">{error}</p>}
      {loading && <div className="page-state">Carregando seus posts...</div>}

      {!loading && (
        <div className="posts-grid">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              isOwner
              onEdit={() => navigate(`/posts/${post.id}/edit`)}
              onDelete={() => handleDelete(post.id)}
              onPostUpdated={handlePostUpdated}
            />
          ))}
        </div>
      )}

      {!loading && posts.length === 0 && <div className="page-state">Voce ainda nao publicou nenhum post.</div>}
    </section>
  );
}

export default ProfilePage;
