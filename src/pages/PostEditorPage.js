import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PostForm from '../components/PostForm';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { uploadImagesToCloudinary } from '../services/cloudinary';

function PostEditorPage({ mode }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const { token } = useAuth();
  const [initialValues, setInitialValues] = useState(null);
  const [loading, setLoading] = useState(mode === 'edit');
  const [saving, setSaving] = useState(false);
  const [places, setPlaces] = useState([]);
  const [placesLoading, setPlacesLoading] = useState(true);
  const [placeSubmitting, setPlaceSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadPost() {
      if (mode !== 'edit') {
        setLoading(false);
        return;
      }

      try {
        const data = await apiRequest(`/api/posts/${id}`);
        setInitialValues({
          placeId: String(data.placeId),
          rating: String(data.rating),
          description: data.description,
          imageFiles: [],
          imageUrls: data.images?.map((image) => image.url) || (data.imageUrl ? [data.imageUrl] : ['']),
        });
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setLoading(false);
      }
    }

    loadPost();
  }, [id, mode]);

  useEffect(() => {
    async function loadPlaces() {
      try {
        const data = await apiRequest('/api/places');
        setPlaces(data);
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setPlacesLoading(false);
      }
    }

    loadPlaces();
  }, []);

  async function handleSubmit(values) {
    setError('');
    setSaving(true);

    try {
      const endpoint = mode === 'edit' ? `/api/posts/${id}` : '/api/posts';
      const method = mode === 'edit' ? 'PUT' : 'POST';
      const formData = new FormData();
      const manualImageUrls = (values.imageUrls || []).map((imageUrl) => imageUrl.trim()).filter(Boolean);
      const uploadedImageUrls = values.imageFiles?.length
        ? await uploadImagesToCloudinary(values.imageFiles, 'orbis/posts')
        : [];

      formData.append('placeId', values.placeId);
      formData.append('rating', values.rating);
      formData.append('description', values.description);
      formData.append('imageUrls', JSON.stringify([...manualImageUrls, ...uploadedImageUrls]));

      await apiRequest(endpoint, { method, body: formData, token });
      navigate('/profile');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleCreatePlace(placeValues) {
    setError('');
    setPlaceSubmitting(true);

    try {
      const createdPlace = await apiRequest('/api/places', {
        method: 'POST',
        body: placeValues,
        token,
      });

      setPlaces((current) => [...current, createdPlace].sort((a, b) => a.name.localeCompare(b.name)));
      return createdPlace;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setPlaceSubmitting(false);
    }
  }

  if (loading) {
    return <div className="page-state">Carregando post...</div>;
  }

  return (
    <section className="page-stack">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{mode === 'edit' ? 'Editar' : 'Criar'}</p>
          <h1>{mode === 'edit' ? 'Atualize sua avaliacao' : 'Publique uma avaliacao de local'}</h1>
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}

      <PostForm
        initialValues={initialValues}
        onSubmit={handleSubmit}
        isSubmitting={saving}
        places={places}
        placesLoading={placesLoading}
        onCreatePlace={handleCreatePlace}
        placeSubmitting={placeSubmitting}
      />
    </section>
  );
}

export default PostEditorPage;
