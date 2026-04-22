import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, firebaseConfigError, firebaseConfigReady } from '../firebase';
import { parseGoogleMapsUrl } from '../utils/maps';

function assertFirebaseConfigured() {
  if (!firebaseConfigReady) {
    throw new Error(firebaseConfigError);
  }
}

function nowIso() {
  return new Date().toISOString();
}

function nowMs() {
  return Date.now();
}

function normalizeUserRecord(id, userData) {
  return {
    id,
    email: userData.email || '',
    displayName: userData.displayName || userData.email?.split('@')[0] || 'Usuario',
    bio: userData.bio || '',
    avatarUrl: userData.avatarUrl || '',
    createdAt: userData.createdAt || nowIso(),
  };
}

function chunkValues(values, size = 10) {
  const chunks = [];

  for (let index = 0; index < values.length; index += size) {
    chunks.push(values.slice(index, index + size));
  }

  return chunks;
}

function serializePlace(placeSnapshot) {
  const place = placeSnapshot.data();

  return {
    id: placeSnapshot.id,
    name: place.name,
    lat: Number(place.lat),
    lng: Number(place.lng),
    googleMapsUrl: place.googleMapsUrl,
    createdAt: place.createdAt,
  };
}

function parseJsonArray(value) {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch (error) {
    return [];
  }
}

async function getUserProfilesByIds(userIds) {
  const uniqueUserIds = [...new Set(userIds.filter(Boolean))];
  const usersById = new Map();

  await Promise.all(
    chunkValues(uniqueUserIds).map(async (userIdChunk) => {
      const snapshots = await getDocs(
        query(collection(db, 'users'), where('__name__', 'in', userIdChunk))
      );

      snapshots.forEach((snapshot) => {
        usersById.set(snapshot.id, normalizeUserRecord(snapshot.id, snapshot.data()));
      });
    })
  );

  return usersById;
}

async function getPlacesByIds(placeIds) {
  const uniquePlaceIds = [...new Set(placeIds.filter(Boolean))];
  const placesById = new Map();

  await Promise.all(
    chunkValues(uniquePlaceIds).map(async (placeIdChunk) => {
      const snapshots = await getDocs(
        query(collection(db, 'places'), where('__name__', 'in', placeIdChunk))
      );

      snapshots.forEach((snapshot) => {
        placesById.set(snapshot.id, serializePlace(snapshot));
      });
    })
  );

  return placesById;
}

async function getUserProfileById(userId) {
  const snapshot = await getDoc(doc(db, 'users', userId));

  if (!snapshot.exists()) {
    throw new Error('Usuario nao encontrado.');
  }

  return normalizeUserRecord(snapshot.id, snapshot.data());
}

async function ensureCurrentUser() {
  assertFirebaseConfigured();

  if (!auth.currentUser) {
    throw new Error('Entre na sua conta para continuar.');
  }

  return auth.currentUser;
}

async function ensureUserProfileDocument(firebaseUser, extraData = {}) {
  const userRef = doc(db, 'users', firebaseUser.uid);
  const userSnapshot = await getDoc(userRef);

  if (!userSnapshot.exists()) {
    const userData = {
      email: firebaseUser.email || '',
      displayName:
        extraData.displayName ||
        firebaseUser.displayName ||
        firebaseUser.email?.split('@')[0] ||
        'Usuario',
      bio: '',
      avatarUrl: '',
      createdAt: nowIso(),
      createdAtMs: nowMs(),
    };

    await setDoc(userRef, userData);
    return normalizeUserRecord(firebaseUser.uid, userData);
  }

  return normalizeUserRecord(userSnapshot.id, userSnapshot.data());
}

function countComments(comments) {
  return comments.reduce((total, comment) => total + 1 + countComments(comment.replies || []), 0);
}

async function getPostComments(postId, viewerId) {
  const commentsQuery = query(
    collection(db, 'posts', postId, 'comments'),
    orderBy('createdAtMs', 'asc')
  );
  const commentSnapshots = await getDocs(commentsQuery);
  const authorsById = await getUserProfilesByIds(
    commentSnapshots.docs.map((commentSnapshot) => commentSnapshot.data().userId)
  );
  const comments = await Promise.all(
    commentSnapshots.docs.map(async (commentSnapshot) => {
      const commentData = commentSnapshot.data();
      const likesSnapshot = await getDocs(
        collection(db, 'posts', postId, 'comments', commentSnapshot.id, 'likes')
      );

      return {
        id: commentSnapshot.id,
        postId,
        parentCommentId: commentData.parentCommentId || null,
        content: commentData.content,
        createdAt: commentData.createdAt,
        likeCount: likesSnapshot.size,
        isLiked: viewerId
          ? likesSnapshot.docs.some((likeDoc) => likeDoc.id === viewerId)
          : false,
        author:
          authorsById.get(commentData.userId) ||
          normalizeUserRecord(commentData.userId, { email: '', displayName: 'Usuario' }),
        replies: [],
      };
    })
  );

  const commentMap = new Map();
  comments.forEach((comment) => {
    commentMap.set(comment.id, { ...comment, replies: [] });
  });

  const rootComments = [];
  comments.forEach((comment) => {
    const currentComment = commentMap.get(comment.id);

    if (comment.parentCommentId && commentMap.has(comment.parentCommentId)) {
      commentMap.get(comment.parentCommentId).replies.push(currentComment);
      return;
    }

    rootComments.push(currentComment);
  });

  return rootComments;
}

async function hydratePost(postSnapshot, viewerId = null, dependencies = {}) {
  const postData = postSnapshot.data();
  const [likesSnapshot, comments] = await Promise.all([
    getDocs(collection(db, 'posts', postSnapshot.id, 'likes')),
    getPostComments(postSnapshot.id, viewerId),
  ]);
  const author =
    dependencies.authorsById?.get(postData.userId) ||
    (await getUserProfileById(postData.userId));
  const place =
    dependencies.placesById?.get(postData.placeId) ||
    serializePlace(await getDoc(doc(db, 'places', postData.placeId)));

  if (!place) {
    throw new Error('Local do post nao encontrado.');
  }

  const images = (postData.imageUrls || []).map((url, index) => ({
    id: `${postSnapshot.id}-${index}`,
    url,
    sortOrder: index,
  }));

  return {
    id: postSnapshot.id,
    placeId: postData.placeId,
    placeName: place.name,
    lat: Number(place.lat),
    lng: Number(place.lng),
    googleMapsUrl: place.googleMapsUrl,
    rating: Number(postData.rating),
    description: postData.description,
    imageUrl: images[0]?.url || '',
    images,
    createdAt: postData.createdAt,
    likeCount: likesSnapshot.size,
    commentCount: countComments(comments),
    isLiked: viewerId ? likesSnapshot.docs.some((likeDoc) => likeDoc.id === viewerId) : false,
    author,
    comments,
  };
}

async function listPosts({ onlyUserId = null, postId = null, viewerId = null } = {}) {
  assertFirebaseConfigured();

  if (postId) {
    const snapshot = await getDoc(doc(db, 'posts', String(postId)));

    if (!snapshot.exists()) {
      throw new Error('Post nao encontrado.');
    }

    return [await hydratePost(snapshot, viewerId)];
  }

  let postsQuery = query(collection(db, 'posts'), orderBy('createdAtMs', 'desc'));

  if (onlyUserId) {
    postsQuery = query(
      collection(db, 'posts'),
      where('userId', '==', onlyUserId),
      orderBy('createdAtMs', 'desc')
    );
  }

  const snapshots = await getDocs(postsQuery);
  const postDocs = snapshots.docs;
  const [authorsById, placesById] = await Promise.all([
    getUserProfilesByIds(postDocs.map((snapshot) => snapshot.data().userId)),
    getPlacesByIds(postDocs.map((snapshot) => snapshot.data().placeId)),
  ]);

  return Promise.all(
    postDocs.map((snapshot) =>
      hydratePost(snapshot, viewerId, {
        authorsById,
        placesById,
      })
    )
  );
}

async function registerUser({ email, password, displayName }) {
  assertFirebaseConfigured();

  if (!email || !password) {
    throw new Error('Email e senha sao obrigatorios.');
  }

  const credentials = await createUserWithEmailAndPassword(auth, email, password);
  const finalDisplayName = displayName?.trim() || email.split('@')[0];
  const createdAt = nowIso();

  await updateFirebaseAuthProfile(credentials.user, {
    displayName: finalDisplayName,
  });

  await setDoc(doc(db, 'users', credentials.user.uid), {
    email,
    displayName: finalDisplayName,
    bio: '',
    avatarUrl: '',
    createdAt,
    createdAtMs: nowMs(),
  });

  return {
    token: null,
    user: {
      id: credentials.user.uid,
      email,
      displayName: finalDisplayName,
      bio: '',
      avatarUrl: '',
      createdAt,
    },
  };
}

async function loginUser({ email, password }) {
  assertFirebaseConfigured();

  if (!email || !password) {
    throw new Error('Email e senha sao obrigatorios.');
  }

  const credentials = await signInWithEmailAndPassword(auth, email, password);
  const user = await ensureUserProfileDocument(credentials.user);

  return {
    token: null,
    user,
  };
}

export async function getCurrentAuthUser() {
  assertFirebaseConfigured();

  if (!auth.currentUser) {
    throw new Error('Acesso negado.');
  }

  return {
    user: await ensureUserProfileDocument(auth.currentUser),
  };
}

async function updateCurrentUserProfile(formData) {
  const firebaseUser = await ensureCurrentUser();
  const displayName = formData.get('displayName');
  const bio = formData.get('bio') || '';
  const avatarUrl = (formData.get('avatarUrl') || '').trim();

  if (!displayName || !displayName.trim()) {
    throw new Error('O nome de exibicao e obrigatorio.');
  }

  await updateFirebaseAuthProfile(firebaseUser, { displayName: displayName.trim() });
  await updateDoc(doc(db, 'users', firebaseUser.uid), {
    displayName: displayName.trim(),
    bio: bio.trim(),
    avatarUrl: avatarUrl || '',
  });

  return {
    user: await getUserProfileById(firebaseUser.uid),
  };
}

async function getPlaces(search = '') {
  assertFirebaseConfigured();

  const snapshots = await getDocs(
    query(collection(db, 'places'), orderBy('nameLower'), limit(100))
  );
  const places = snapshots.docs.map(serializePlace);
  const normalizedSearch = search.trim().toLowerCase();

  if (!normalizedSearch) {
    return places;
  }

  return places.filter((place) => place.name.toLowerCase().includes(normalizedSearch));
}

async function createPlace({ name, googleMapsUrl }) {
  const firebaseUser = await ensureCurrentUser();
  const coordinates = parseGoogleMapsUrl(googleMapsUrl);

  if (!name || !googleMapsUrl) {
    throw new Error('Nome do local e link do Google Maps sao obrigatorios.');
  }

  if (!coordinates) {
    throw new Error('Nao foi possivel extrair as coordenadas do link do Google Maps.');
  }

  const existingPlaces = await getDocs(
    query(collection(db, 'places'), where('nameLower', '==', name.trim().toLowerCase()))
  );

  if (!existingPlaces.empty) {
    throw new Error('Ja existe um local cadastrado com esse nome.');
  }

  const placeRef = await addDoc(collection(db, 'places'), {
    name: name.trim(),
    nameLower: name.trim().toLowerCase(),
    lat: coordinates.lat,
    lng: coordinates.lng,
    googleMapsUrl: googleMapsUrl.trim(),
    createdAt: nowIso(),
    createdAtMs: nowMs(),
    createdBy: firebaseUser.uid,
  });

  return serializePlace(await getDoc(placeRef));
}

async function createOrUpdatePost(path, method, formData) {
  const firebaseUser = await ensureCurrentUser();
  const postIdMatch = path.match(/^\/api\/posts\/([^/]+)$/);
  const postId = postIdMatch?.[1] || null;
  const placeId = formData.get('placeId');
  const rating = formData.get('rating');
  const description = formData.get('description');
  const imageUrls = parseJsonArray(formData.get('imageUrls'));

  if (!placeId || !rating || !description) {
    throw new Error('Preencha todos os campos do post.');
  }

  if (!imageUrls.length) {
    throw new Error('Informe ao menos uma URL de imagem para o post.');
  }

  const placeSnapshot = await getDoc(doc(db, 'places', String(placeId)));

  if (!placeSnapshot.exists()) {
    throw new Error('Local nao encontrado.');
  }

  if (method === 'POST') {
    const postRef = await addDoc(collection(db, 'posts'), {
      placeId: String(placeId),
      rating: Number(rating),
      description: description.trim(),
      imageUrls,
      userId: firebaseUser.uid,
      createdAt: nowIso(),
      createdAtMs: nowMs(),
    });

    return (await listPosts({ postId: postRef.id, viewerId: firebaseUser.uid }))[0];
  }

  if (!postId) {
    throw new Error('Post nao encontrado.');
  }

  const postRef = doc(db, 'posts', postId);
  const postSnapshot = await getDoc(postRef);

  if (!postSnapshot.exists()) {
    throw new Error('Post nao encontrado.');
  }

  const currentPost = postSnapshot.data();

  if (currentPost.userId !== firebaseUser.uid) {
    throw new Error('Voce nao pode editar este post.');
  }

  await updateDoc(postRef, {
    placeId: String(placeId),
    rating: Number(rating),
    description: description.trim(),
    imageUrls,
  });

  return (await listPosts({ postId, viewerId: firebaseUser.uid }))[0];
}

async function deletePost(postId) {
  const firebaseUser = await ensureCurrentUser();
  const postRef = doc(db, 'posts', String(postId));
  const postSnapshot = await getDoc(postRef);

  if (!postSnapshot.exists()) {
    throw new Error('Post nao encontrado.');
  }

  const post = postSnapshot.data();

  if (post.userId !== firebaseUser.uid) {
    throw new Error('Voce nao pode deletar este post.');
  }

  const commentsSnapshot = await getDocs(collection(db, 'posts', String(postId), 'comments'));
  await Promise.all(
    commentsSnapshot.docs.map(async (commentDoc) => {
      const likesSnapshot = await getDocs(
        collection(db, 'posts', String(postId), 'comments', commentDoc.id, 'likes')
      );
      await Promise.all(likesSnapshot.docs.map((likeDoc) => deleteDoc(likeDoc.ref)));
      await deleteDoc(commentDoc.ref);
    })
  );

  const likesSnapshot = await getDocs(collection(db, 'posts', String(postId), 'likes'));
  await Promise.all(likesSnapshot.docs.map((likeDoc) => deleteDoc(likeDoc.ref)));
  await deleteDoc(postRef);

  return { message: 'Post removido com sucesso.' };
}

async function togglePostLike(postId, shouldLike) {
  const firebaseUser = await ensureCurrentUser();
  const postRef = doc(db, 'posts', String(postId));
  const postSnapshot = await getDoc(postRef);

  if (!postSnapshot.exists()) {
    throw new Error('Post nao encontrado.');
  }

  const likeRef = doc(db, 'posts', String(postId), 'likes', firebaseUser.uid);

  if (shouldLike) {
    await setDoc(likeRef, { userId: firebaseUser.uid, createdAt: nowIso() });
  } else {
    await deleteDoc(likeRef);
  }

  return (await listPosts({ postId, viewerId: firebaseUser.uid }))[0];
}

async function createComment(postId, { content, parentCommentId = null }) {
  const firebaseUser = await ensureCurrentUser();

  if (!content || !content.trim()) {
    throw new Error('Escreva um comentario.');
  }

  const postSnapshot = await getDoc(doc(db, 'posts', String(postId)));

  if (!postSnapshot.exists()) {
    throw new Error('Post nao encontrado.');
  }

  if (parentCommentId) {
    const parentSnapshot = await getDoc(
      doc(db, 'posts', String(postId), 'comments', String(parentCommentId))
    );

    if (!parentSnapshot.exists()) {
      throw new Error('Comentario pai invalido.');
    }
  }

  await addDoc(collection(db, 'posts', String(postId), 'comments'), {
    userId: firebaseUser.uid,
    content: content.trim(),
    parentCommentId: parentCommentId || null,
    createdAt: nowIso(),
    createdAtMs: nowMs(),
  });

  return (await listPosts({ postId, viewerId: firebaseUser.uid }))[0];
}

async function toggleCommentLike(postId, commentId, shouldLike) {
  const firebaseUser = await ensureCurrentUser();
  const likeRef = doc(
    db,
    'posts',
    postId,
    'comments',
    commentId,
    'likes',
    firebaseUser.uid
  );

  if (shouldLike) {
    await setDoc(likeRef, { userId: firebaseUser.uid, createdAt: nowIso() });
  } else {
    await deleteDoc(likeRef);
  }

  return (await listPosts({ postId, viewerId: firebaseUser.uid }))[0];
}

export function subscribeToAuthState(callback) {
  assertFirebaseConfigured();
  return onAuthStateChanged(auth, callback);
}

export async function logoutUser() {
  assertFirebaseConfigured();
  await signOut(auth);
}

export async function apiRequestFirebase(path, options = {}) {
  assertFirebaseConfigured();

  const { method = 'GET', body } = options;
  const upperMethod = method.toUpperCase();

  if (path === '/api/auth/register' && upperMethod === 'POST') {
    return registerUser(body);
  }

  if (path === '/api/auth/login' && upperMethod === 'POST') {
    return loginUser(body);
  }

  if (path === '/api/auth/me' && upperMethod === 'GET') {
    return getCurrentAuthUser();
  }

  if (path === '/api/places' && upperMethod === 'GET') {
    return getPlaces('');
  }

  if (path === '/api/places' && upperMethod === 'POST') {
    return createPlace(body);
  }

  if (path === '/api/posts' && upperMethod === 'GET') {
    return listPosts({ viewerId: auth.currentUser?.uid || null });
  }

  if (path === '/api/posts/mine' && upperMethod === 'GET') {
    const currentUser = await ensureCurrentUser();
    return listPosts({ onlyUserId: currentUser.uid, viewerId: currentUser.uid });
  }

  if (path === '/api/posts' && upperMethod === 'POST') {
    return createOrUpdatePost(path, upperMethod, body);
  }

  if (path === '/api/users/me' && upperMethod === 'PUT') {
    return updateCurrentUserProfile(body);
  }

  const postIdMatch = path.match(/^\/api\/posts\/([^/]+)$/);
  if (postIdMatch && upperMethod === 'GET') {
    return (await listPosts({ postId: postIdMatch[1], viewerId: auth.currentUser?.uid || null }))[0];
  }

  if (postIdMatch && upperMethod === 'PUT') {
    return createOrUpdatePost(path, upperMethod, body);
  }

  if (postIdMatch && upperMethod === 'DELETE') {
    return deletePost(postIdMatch[1]);
  }

  const postLikeMatch = path.match(/^\/api\/posts\/([^/]+)\/like$/);
  if (postLikeMatch && upperMethod === 'POST') {
    return togglePostLike(postLikeMatch[1], true);
  }

  if (postLikeMatch && upperMethod === 'DELETE') {
    return togglePostLike(postLikeMatch[1], false);
  }

  const postCommentMatch = path.match(/^\/api\/posts\/([^/]+)\/comments$/);
  if (postCommentMatch && upperMethod === 'POST') {
    return createComment(postCommentMatch[1], {
      content: body?.content,
      parentCommentId: body?.parentCommentId || null,
    });
  }

  const commentLikeMatch = path.match(/^\/api\/posts\/([^/]+)\/comments\/([^/]+)\/like$/);
  if (commentLikeMatch && upperMethod === 'POST') {
    return toggleCommentLike(commentLikeMatch[1], commentLikeMatch[2], true);
  }

  if (commentLikeMatch && upperMethod === 'DELETE') {
    return toggleCommentLike(commentLikeMatch[1], commentLikeMatch[2], false);
  }

  throw new Error(`Operacao Firebase ainda nao implementada para ${upperMethod} ${path}.`);
}
