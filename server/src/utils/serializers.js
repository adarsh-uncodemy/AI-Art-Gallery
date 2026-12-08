const { idOf } = require('./helpers');

const userPublic = (u) => ({
  id: u._id, name: u.name, avatarUrl: u.avatarUrl, bio: u.bio, createdAt: u.createdAt,
});
const userSelf = (u) => ({ ...userPublic(u), email: u.email, role: u.role, status: u.status });

// ownerId may be a populated user document or a plain id.
function artworkDTO(a, viewer, liked = false) {
  const populated = a.ownerId && a.ownerId.name ? a.ownerId : null;
  const isOwner = viewer && idOf(a.ownerId) === String(viewer._id);
  const isAdmin = viewer && viewer.role === 'admin';
  return {
    id: a._id,
    title: a.title,
    description: a.description,
    imageUrl: a.imageUrl,
    prompt: a.showPrompt || isOwner || isAdmin ? a.prompt : undefined,
    showPrompt: a.showPrompt,
    tags: a.tags,
    category: a.category,
    style: a.style,
    visibility: a.visibility,
    status: a.status,
    isAiGenerated: a.isAiGenerated,
    likeCount: a.likeCount,
    commentCount: a.commentCount,
    createdAt: a.createdAt,
    ownerId: idOf(a.ownerId),
    owner: populated ? userPublic(populated) : undefined,
    liked,
  };
}

const generationDTO = (g) => {
  const art = g.artworkId && g.artworkId.title ? g.artworkId : null;
  return {
    id: g._id, prompt: g.prompt, negativePrompt: g.negativePrompt, style: g.style,
    aspectRatio: g.aspectRatio, provider: g.provider, model: g.model, status: g.status,
    assetUrl: g.assetUrl, errorCode: g.errorCode, width: g.width, height: g.height,
    createdAt: g.createdAt, completedAt: g.completedAt, artworkId: idOf(g.artworkId),
    artwork: art ? { id: art._id, title: art.title, visibility: art.visibility, imageUrl: art.imageUrl } : undefined,
  };
};

module.exports = { userPublic, userSelf, artworkDTO, generationDTO };
