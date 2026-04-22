function ImageModal({ imageUrl, title, onClose }) {
  if (!imageUrl) {
    return null;
  }

  return (
    <div className="lightbox" onClick={onClose} role="presentation">
      <button type="button" className="lightbox__close" onClick={onClose}>
        Fechar
      </button>
      <div className="lightbox__content" onClick={(event) => event.stopPropagation()} role="presentation">
        <img src={imageUrl} alt={title} />
        <p>{title}</p>
      </div>
    </div>
  );
}

export default ImageModal;
