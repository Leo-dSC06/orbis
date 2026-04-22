const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME;
const uploadPreset = process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET;

function ensureCloudinaryConfigured() {
  if (!cloudName || !uploadPreset) {
    throw new Error(
      'Configure REACT_APP_CLOUDINARY_CLOUD_NAME e REACT_APP_CLOUDINARY_UPLOAD_PRESET para usar upload de arquivos.'
    );
  }
}

export async function uploadImageToCloudinary(file, folder = 'orbis/posts') {
  ensureCloudinaryConfigured();

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', folder);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error?.message || 'Nao foi possivel enviar a imagem para o Cloudinary.');
  }

  return data.secure_url;
}

export async function uploadImagesToCloudinary(files, folder = 'orbis/posts') {
  return Promise.all(files.map((file) => uploadImageToCloudinary(file, folder)));
}
