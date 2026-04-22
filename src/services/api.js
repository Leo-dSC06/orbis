import { apiRequestFirebase } from './firebaseApi';

export async function apiRequest(path, options = {}) {
  try {
    return await apiRequestFirebase(path, options);
  } catch (error) {
    throw new Error(error.message || 'Erro ao processar a requisicao.');
  }
}
