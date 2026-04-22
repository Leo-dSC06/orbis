const { buildFileUrl } = require('./image');

function formatUser(req, user) {
  if (!user) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    bio: user.bio || '',
    avatarUrl: buildFileUrl(req, user.avatarUrl),
    createdAt: user.createdAt,
  };
}

module.exports = {
  formatUser,
};
