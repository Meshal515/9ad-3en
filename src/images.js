// Finds a real picture for a subject. Only links are stored: the player's own
// device downloads each picture straight from its source and keeps it cached.
const UA = { 'user-agent': 'sad-ain-trivia/1.0' };
const get = async (url, init = {}) => {
  for (let i = 1; ; i++) {
    const res = await fetch(url, { ...init, headers: { ...UA, ...init.headers } });
    if (res.ok) return res.json();
    if (res.status !== 429 || i === 6) throw new Error(`${new URL(url).host} ${res.status}`);
    await res.body?.cancel();
    await new Promise((r) => setTimeout(r, i * 1000 + Math.random() * 1000));
  }
};
const plain = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim();
// The search result has to share the subject's words, or it is a different thing.
const matches = (found, wanted) => {
  const f = plain(found).split(' '), w = plain(wanted).split(' ').filter((x) => x.length > 2 && x !== 'the');
  return w.length === 0 || w.filter((x) => f.includes(x)).length >= Math.ceil(w.length / 2);
};

const spread = (list, n) => list.filter((_, i) => i % Math.max(1, Math.ceil(list.length / n)) === 0);

const anilist = (query, search) =>
  get('https://graphql.anilist.co', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables: { search } }) });
const cinemeta = (type) => async (search) => {
  const { metas = [] } = await get(`https://v3-cinemeta.strem.io/catalog/${type}/top/search=${encodeURIComponent(search)}.json`);
  const hit = metas.find((m) => plain(m.name) === plain(search)) ?? metas[0];
  if (!hit || !matches(hit.name, search)) return null;
  const { meta } = await get(`https://v3-cinemeta.strem.io/meta/${type}/${hit.id}.json`);
  const page = `https://www.imdb.com/title/${hit.id}/`;
  const stills = (meta?.videos ?? []).filter((v) => v.season > 0 && v.thumbnail).map((v) => v.thumbnail);
  return [meta?.background, ...spread(stills, 8)].filter(Boolean).map((url) => ({ url, page, credit: 'Cinemeta' }));
};

export const SOURCES = {
  // "Name | Anime": the anime settles which of several same-named characters is meant.
  async anilist_character(search) {
    const [name, anime = ''] = search.split('|').map((x) => x.trim());
    const { data } = await anilist('query($search:String){Page(perPage:8){characters(search:$search){name{full alternative} image{large} siteUrl media(perPage:10){nodes{title{romaji english}}}}}}', name);
    return data.Page.characters
      .filter((c) => matches([c.name.full, ...c.name.alternative].join(' '), name) && !c.image.large.includes('default'))
      .filter((c) => !anime || c.media.nodes.some((m) => matches(`${m.title.romaji} ${m.title.english ?? ''}`, anime)))
      .slice(0, 1).map((c) => ({ url: c.image.large, page: c.siteUrl, credit: 'AniList' }));
  },
  async anilist_anime(search) {
    const { data } = await anilist('query($search:String){Media(search:$search,type:ANIME){coverImage{extraLarge} siteUrl}}', search);
    return data?.Media && { url: data.Media.coverImage.extraLarge, page: data.Media.siteUrl, credit: 'AniList' };
  },
  cinemeta_movie: cinemeta('movie'),
  cinemeta_series: cinemeta('series'),
  async steam_game(search) {
    const { items = [] } = await get(`https://store.steampowered.com/api/storesearch/?l=english&cc=US&term=${encodeURIComponent(search)}`);
    const hit = items.find((i) => i.type === 'app' && matches(i.name, search));
    if (!hit) return null;
    const { data } = (await get(`https://store.steampowered.com/api/appdetails?appids=${hit.id}&filters=screenshots`))[hit.id];
    return data?.screenshots?.map((x) => ({ url: x.path_full, page: `https://store.steampowered.com/app/${hit.id}/`, credit: 'Steam' }));
  },
  // Free-licensed lead images only (pilicense=free).
  async wikipedia(title) {
    const { query } = await get(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', titles: title, redirects: 1, prop: 'pageimages', piprop: 'thumbnail|name', pithumbsize: 960, pilicense: 'free', format: 'json' })}`);
    const p = Object.values(query?.pages ?? {})[0];
    return p?.thumbnail ? { url: p.thumbnail.source.split('?')[0], page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.pageimage)}`, credit: 'Wikimedia Commons' } : null;
  },
};

// `used` holds every link already taken, so no picture ever appears twice.
export async function findImage({ source, query }, used = new Set()) {
  if (!SOURCES[source] || !query?.trim()) return null;
  try {
    for (const hit of [(await SOURCES[source](query.trim())) ?? []].flat()) {
      if (!hit?.url || used.has(hit.url)) continue;
      used.add(hit.url);
      // Some catalogue entries point at pictures that no longer exist.
      const res = await fetch(hit.url, { method: 'HEAD', headers: UA });
      if (res.ok && res.headers.get('content-type')?.startsWith('image/')) return hit;
    }
    return null;
  } catch (error) {
    console.log(`no picture for ${source} "${query}": ${error.message}`);
    return null;
  }
}
