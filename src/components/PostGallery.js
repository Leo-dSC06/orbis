import { useEffect, useMemo, useState } from 'react';
import Icon from './Icon';
import ImageModal from './ImageModal';

function PostGallery({ images = [], title, compact = false }) {
  const normalizedImages = useMemo(() => {
    if (images.length > 0) {
      return images;
    }

    return [];
  }, [images]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showLightbox, setShowLightbox] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
  }, [normalizedImages]);

  if (!normalizedImages.length) {
    return null;
  }

  const activeImage = normalizedImages[Math.min(activeIndex, normalizedImages.length - 1)];

  function goToPrevious() {
    setActiveIndex((current) => (current === 0 ? normalizedImages.length - 1 : current - 1));
  }

  function goToNext() {
    setActiveIndex((current) => (current + 1) % normalizedImages.length);
  }

  return (
    <>
      <div className={`post-gallery ${compact ? 'post-gallery--compact' : ''}`}>
        <div className="post-gallery__frame">
          <button type="button" className="post-gallery__media-button" onClick={() => setShowLightbox(true)}>
            <img src={activeImage.url} alt={title} className="post-gallery__image" />
          </button>

          {normalizedImages.length > 1 && (
            <>
              <button type="button" className="post-gallery__nav post-gallery__nav--prev" onClick={goToPrevious}>
                <Icon name="chevron-left" className="button-icon" />
              </button>
              <button type="button" className="post-gallery__nav post-gallery__nav--next" onClick={goToNext}>
                <Icon name="chevron-right" className="button-icon" />
              </button>
              <div className="post-gallery__counter">
                {activeIndex + 1}/{normalizedImages.length}
              </div>
            </>
          )}
        </div>

        {normalizedImages.length > 1 && !compact && (
          <div className="post-gallery__thumbs">
            {normalizedImages.map((image, index) => (
              <button
                key={image.id || `${image.url}-${index}`}
                type="button"
                className={`post-gallery__thumb ${index === activeIndex ? 'post-gallery__thumb--active' : ''}`}
                onClick={() => setActiveIndex(index)}
              >
                <img src={image.url} alt={`${title} ${index + 1}`} />
              </button>
            ))}
          </div>
        )}
      </div>

      <ImageModal
        imageUrl={showLightbox ? activeImage.url : ''}
        title={title}
        onClose={() => setShowLightbox(false)}
      />
    </>
  );
}

export default PostGallery;
