function buildFileUrl(req, imagePath) {
  if (!imagePath) {
    return '';
  }

  if (/^https?:\/\//i.test(imagePath)) {
    return imagePath;
  }

  return `${req.protocol}://${req.get('host')}${imagePath}`;
}

function normalizeStoredImagePath(imageUrl) {
  if (!imageUrl) {
    return '';
  }

  try {
    const parsedUrl = new URL(imageUrl);
    return parsedUrl.pathname;
  } catch (error) {
    return imageUrl;
  }
}

module.exports = {
  buildFileUrl,
  normalizeStoredImagePath,
};
