import { useEffect, useMemo, useState } from 'react';

const initialState = {
  placeId: '',
  rating: '5',
  description: '',
  imageFiles: [],
  imageUrls: [''],
};

function PostForm({
  initialValues,
  onSubmit,
  isSubmitting,
  places,
  placesLoading,
  onCreatePlace,
  placeSubmitting,
}) {
  const [formData, setFormData] = useState(initialValues || initialState);
  const [placeSearch, setPlaceSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [newPlaceData, setNewPlaceData] = useState({ name: '', googleMapsUrl: '' });

  useEffect(() => {
    if (initialValues) {
      setFormData(initialValues);
      const selectedPlace = places.find((place) => String(place.id) === String(initialValues.placeId));

      if (selectedPlace) {
        setPlaceSearch(selectedPlace.name);
      }
    }
  }, [initialValues, places]);

  const filteredPlaces = useMemo(() => {
    const normalizedSearch = placeSearch.trim().toLowerCase();

    if (!normalizedSearch) {
      return places.slice(0, 6);
    }

    return places
      .filter((place) => place.name.toLowerCase().includes(normalizedSearch))
      .slice(0, 6);
  }, [placeSearch, places]);

  const selectedPlace = places.find((place) => String(place.id) === String(formData.placeId));

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleImageUrlChange(index, value) {
    setFormData((current) => ({
      ...current,
      imageUrls: (current.imageUrls || []).map((imageUrl, currentIndex) =>
        currentIndex === index ? value : imageUrl
      ),
    }));
  }

  function handleFileChange(event) {
    const files = Array.from(event.target.files || []);

    setFormData((current) => ({
      ...current,
      imageFiles: files,
    }));
  }

  function selectPlace(place) {
    setPlaceSearch(place.name);
    setShowSuggestions(false);
    setFormData((current) => ({
      ...current,
      placeId: String(place.id),
    }));
  }

  function handleAddImageUrl() {
    setFormData((current) => ({
      ...current,
      imageUrls: [...(current.imageUrls || []), ''],
    }));
  }

  function handleRemoveImageUrl(indexToRemove) {
    setFormData((current) => {
      const nextImageUrls = (current.imageUrls || []).filter((_, index) => index !== indexToRemove);

      return {
        ...current,
        imageUrls: nextImageUrls.length ? nextImageUrls : [''],
      };
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit(formData);
  }

  async function handleCreatePlace(event) {
    event.preventDefault();
    const createdPlace = await onCreatePlace(newPlaceData);

    if (!createdPlace) {
      return;
    }

    setNewPlaceData({ name: '', googleMapsUrl: '' });
    selectPlace(createdPlace);
  }

  return (
    <div className="editor-layout">
      <form className="panel form-grid" onSubmit={handleSubmit}>
        <div className="form-section">
          <div>
            <h2>Escolha um local</h2>
            <p className="muted">Busque qualquer local ja cadastrado no Maps para avaliar.</p>
          </div>

          <label className="autocomplete">
            Buscar local
            <input
              value={placeSearch}
              onChange={(event) => {
                setPlaceSearch(event.target.value);
                setShowSuggestions(true);
                setFormData((current) => ({
                  ...current,
                  placeId: '',
                }));
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Digite um cafe, parque, loja, museu, bairro..."
            />
            {showSuggestions && (
              <div className="autocomplete__panel">
                {placesLoading && <p className="autocomplete__empty">Carregando locais...</p>}
                {!placesLoading &&
                  filteredPlaces.map((place) => (
                    <button
                      key={place.id}
                      type="button"
                      className="autocomplete__option"
                      onClick={() => selectPlace(place)}
                    >
                      <strong>{place.name}</strong>
                      <span>
                        {Number(place.lat).toFixed(3)}, {Number(place.lng).toFixed(3)}
                      </span>
                    </button>
                  ))}
                {!placesLoading && filteredPlaces.length === 0 && (
                  <p className="autocomplete__empty">Nenhum local encontrado. Cadastre um novo ao lado.</p>
                )}
              </div>
            )}
          </label>

          {selectedPlace && (
            <div className="selected-place">
              <strong>{selectedPlace.name}</strong>
              <span>
                Coordenadas: {Number(selectedPlace.lat).toFixed(4)}, {Number(selectedPlace.lng).toFixed(4)}
              </span>
            </div>
          )}
        </div>

        <div className="form-section">
          <div>
            <h2>Sua review</h2>
          </div>

          <label>
            Nota
            <select name="rating" value={formData.rating} onChange={handleChange}>
              {[1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label>
            Descricao
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="5"
              placeholder="Conte como foi o atendimento, ambiente, estrutura ou experiencia no local."
              required
            />
          </label>

          <label>
            Fotos da publicacao
            <input type="file" accept="image/*" multiple onChange={handleFileChange} />
            <div className="image-url-list">
              {(formData.imageUrls || []).map((imageUrl, index) => (
                <div key={`image-url-${index}`} className="image-url-list__item">
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(event) => handleImageUrlChange(index, event.target.value)}
                    placeholder="Cole a URL de uma imagem"
                  />
                  <button
                    type="button"
                    className="button button--ghost button--small"
                    onClick={() => handleRemoveImageUrl(index)}
                    disabled={(formData.imageUrls || []).length === 1}
                  >
                    Remover
                  </button>
                </div>
              ))}
              <button type="button" className="button button--ghost button--small" onClick={handleAddImageUrl}>
                Adicionar outra imagem
              </button>
            </div>
          </label>

          {formData.imageUrls?.some((imageUrl) => imageUrl.trim()) && (
            <div className="image-preview">
              <span className="muted">Preview das imagens</span>
              <div className="image-preview__grid">
                {formData.imageUrls.filter((imageUrl) => imageUrl.trim()).map((imageUrl) => (
                  <div key={imageUrl} className="image-preview__item">
                    <img src={imageUrl} alt="Preview atual do post" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {formData.imageFiles?.length > 0 && (
            <div className="image-preview">
              <span className="muted">
                {formData.imageFiles.length} arquivo(s) selecionado(s) para upload no Cloudinary
              </span>
              <div className="image-preview__grid">
                {formData.imageFiles.map((imageFile) => (
                  <div key={`${imageFile.name}-${imageFile.size}`} className="image-preview__item image-preview__item--file">
                    <span>{imageFile.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button className="button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Salvar post'}
          </button>
        </div>
      </form>

      <form className="panel form-grid" onSubmit={handleCreatePlace}>
        <div className="form-section">
          <div>
            <h2>Cadastrar novo local</h2>
            <p className="muted">
              Cole um link do Google Maps para puxar as coordenadas automaticamente e reutilizar o local depois.
            </p>
          </div>

          <label>
            Nome do local
            <input
              value={newPlaceData.name}
              onChange={(event) =>
                setNewPlaceData((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Ex: Museu do Louvre"
              required
            />
          </label>

          <label>
            Link do Google Maps
            <input
              value={newPlaceData.googleMapsUrl}
              onChange={(event) =>
                setNewPlaceData((current) => ({ ...current, googleMapsUrl: event.target.value }))
              }
              placeholder="Cole aqui o link do Google Maps"
              required
            />
          </label>

          <button className="button button--ghost" type="submit" disabled={placeSubmitting}>
            {placeSubmitting ? 'Cadastrando local...' : 'Cadastrar local'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default PostForm;
