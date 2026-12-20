import { createHash } from 'node:crypto';

// Accept only an explicitly selected posts export, never an entire account archive.
// Meta export shapes vary; reject unknown shapes instead of guessing.
export function importInstagramPosts(input) {
  const posts = Array.isArray(input) ? input : input?.ig_posts;
  if (!Array.isArray(posts)) throw new Error('Expected a posts array or ig_posts array');
  const drafts = new Map();
  for (const post of posts) {
    if (!post || !Array.isArray(post.media) || !post.media.length) throw new Error('Unsupported post record: expected media array');
    const media = post.media.map(m => {
      if (typeof m?.uri !== 'string' || !m.uri || /^(?:[a-z]+:|[\\/])/i.test(m.uri) || m.uri.split(/[\\/]/).includes('..')) throw new Error('Invalid relative media path');
      return { path: m.uri, timestamp: Number.isFinite(m.creation_timestamp) ? m.creation_timestamp : null };
    });
    const caption = typeof post.title === 'string' && post.title.trim() ? post.title : (typeof post.media[0].title === 'string' ? post.media[0].title : '');
    const timestamp = Number.isFinite(post.creation_timestamp) ? post.creation_timestamp : media[0].timestamp;
    const id = 'ig-' + createHash('sha256').update(JSON.stringify(media.map(m => m.path).sort())).digest('hex').slice(0,24);
    if (drafts.has(id)) continue;
    drafts.set(id, { id, state:'draft', source:{ kind:'instagram-owner-export', timestamp, media }, caption, place:null, themes:[], editorialApproval:null, rightsConfirmed:false });
  }
  return [...drafts.values()];
}
