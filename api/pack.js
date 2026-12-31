// Fonction Vercel : la clé vient de la variable d'environnement YOUTUBE_API_KEY.
let pool = [], last = 0;
const pick = a => a[Math.random() * a.length | 0];

async function api(route, params) {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${route}?${new URLSearchParams({ ...params, key: process.env.YOUTUBE_API_KEY })}`);
  const j = await r.json();
  if (!r.ok) throw Error(j.error?.message || r.status);
  return j.items;
}

module.exports = async (req, res) => {
  try {
    if (!process.env.YOUTUBE_API_KEY) throw Error('variable YOUTUBE_API_KEY manquante dans Vercel.');
    if (pool.length < 5 || Date.now() - last > 20 * 60 * 1000) {
      const abc = 'abcdefghijklmnopqrstuvwxyz0123456789', year = 2006 + (Math.random() * 21 | 0);
      const found = await api('search', { part: 'id', type: 'video', maxResults: 50, safeSearch: 'strict',
        q: pick(abc) + pick(abc), order: pick(['relevance', 'date', 'viewCount', 'rating']),
        publishedAfter: `${year}-01-01T00:00:00Z`, publishedBefore: `${year + 1}-01-01T00:00:00Z` });
      if (found.length) {
        const items = await api('videos', { part: 'snippet,statistics', id: found.map(x => x.id.videoId).join() });
        pool = items.map(x => ({ id: x.id, t: x.snippet.title, ch: x.snippet.channelTitle,
          img: x.snippet.thumbnails.medium.url, v: +x.statistics.viewCount || 0, l: +x.statistics.likeCount || 0 }));
        last = Date.now();
      }
    }
    if (pool.length < 5) throw Error('aucune vidéo trouvée, réessaie.');
    // Le cache de Vercel garde la réponse 20 minutes pour économiser le quota.
    res.setHeader('Cache-Control', 'public, s-maxage=1200');
    res.status(200).json(pool);
  } catch (e) {
    console.error(e.message);
    res.status(503).json({ error: e.message });
  }
};
