const Rec = (() => {
  const DAY = 86400000, jit = {};
  const J = id => { if(jit[id] === undefined) jit[id] = Math.random(); return jit[id]; };

  async function signals(me){
    const counts = {};
    const cr = await db.rpc("like_counts");
    (cr.data || []).forEach(r => { counts[r.artwork_id] = Number(r.n); });
    const follows = (await db.from("follows").select("follower_id,artist_id")).data || [];
    const s = {counts, follows, co:{}, mine:new Set(), saved:new Set(), following:new Set()};
    follows.forEach(f => { if(f.follower_id === me) s.following.add(f.artist_id); });
    if(me){
      const lk = await db.from("likes").select("artwork_id").eq("user_id", me);
      (lk.data || []).forEach(x => s.mine.add(x.artwork_id));
      const sv = await db.from("saves").select("artwork_id").eq("user_id", me);
      (sv.data || []).forEach(x => s.saved.add(x.artwork_id));
    }
    return s;
  }

  async function loadCo(id, s){
    if(s.co[id]) return;
    const r = await db.rpc("co_liked", {a:id});
    const m = {}; (r.data || []).forEach(x => { m[x.artwork_id] = Number(x.n); });
    s.co[id] = m;
  }

  function taste(works, s){
    const cat = {}, art = {}, byId = new Map(works.map(w => [w.id, w]));
    const add = (id, wt) => { const w = byId.get(id); if(!w) return; cat[w.category] = (cat[w.category] || 0) + wt; art[w.artist_id] = (art[w.artist_id] || 0) + wt; };
    s.mine.forEach(id => add(id, 2));
    s.saved.forEach(id => add(id, 3));
    const norm = o => { const m = Math.max(1, ...Object.values(o)); for(const k in o) o[k] /= m; };
    norm(cat); norm(art);
    return {cat, art};
  }

  function diversify(list){
    const out = [], rest = list.slice();
    while(rest.length){
      const last = out.length ? out[out.length - 1].artist_id : null;
      let i = rest.findIndex(w => w.artist_id !== last);
      if(i < 0) i = 0;
      out.push(rest.splice(i, 1)[0]);
    }
    return out;
  }

  function withDiscovery(ranked, t){
    const top = Object.keys(t.cat).filter(k => t.cat[k] >= 0.6);
    const outside = ranked.filter(w => !top.includes(w.category)).sort((a, b) => J(a.id) - J(b.id));
    const out = [], used = new Set();
    let o = 0, r = 0;
    for(let i = 0; out.length < ranked.length; i++){
      let pick = null;
      if(top.length && (i + 1) % 5 === 0){
        while(o < outside.length && used.has(outside[o].id)) o++;
        if(o < outside.length) pick = outside[o++];
      }
      if(!pick){
        while(r < ranked.length && used.has(ranked[r].id)) r++;
        if(r >= ranked.length) break;
        pick = ranked[r++];
      }
      used.add(pick.id); out.push(pick);
    }
    return out;
  }

  function forYou(works, s, me){
    const t = taste(works, s), lc = s.counts, now = Date.now();
    const has = Object.keys(t.cat).length > 0 || s.following.size > 0;
    const ranked = works.filter(w => w.artist_id !== me).map(w => {
      const age = Math.max(0, (now - new Date(w.created_at).getTime()) / DAY) || 0;
      const n = lc[w.id] || 0;
      let sc = 0.8 / (1 + age / 7) + 0.5 * Math.log(1 + n) / 3 + 0.15 * J(w.id);
      if(n < 2) sc += 0.25;
      if(has){
        sc += 1.6 * (t.cat[w.category] || 0) + 1.0 * (t.art[w.artist_id] || 0);
        if(s.following.has(w.artist_id)) sc += 1.2;
      }
      if(s.mine.has(w.id)) sc -= 1.5;
      return {w, sc};
    }).sort((a, b) => b.sc - a.sc).map(x => x.w);
    return diversify(withDiscovery(ranked, t));
  }

  function related(x, works, s){
    const lc = s.counts, co = s.co[x.id] || {};
    return works.filter(w => w.id !== x.id).map(w => ({w, sc:
      1.2 * Math.min(co[w.id] || 0, 4) / 4 + (w.category === x.category ? 0.8 : 0) + (w.artist_id === x.artist_id ? 0.6 : 0) +
      0.3 * Math.log(1 + (lc[w.id] || 0)) / 3 + 0.25 * J(w.id)
    })).sort((a, b) => b.sc - a.sc).map(o => o.w);
  }

  function artists(me, profiles, works, s){
    const t = taste(works, s);
    const fol = {}, fof = {}, byArtist = {};
    s.follows.forEach(f => { fol[f.artist_id] = (fol[f.artist_id] || 0) + 1; });
    s.follows.forEach(f => { if(s.following.has(f.follower_id) && f.artist_id !== me) fof[f.artist_id] = (fof[f.artist_id] || 0) + 1; });
    works.forEach(w => (byArtist[w.artist_id] = byArtist[w.artist_id] || []).push(w));
    return profiles.filter(p => p.id !== me && !s.following.has(p.id) && byArtist[p.id]).map(p => {
      const ws = byArtist[p.id];
      const match = ws.reduce((a, w) => a + (t.cat[w.category] || 0), 0) / ws.length;
      const liked = t.art[p.id] || 0, friends = Math.min(fof[p.id] || 0, 3) / 3, fresh = (fol[p.id] || 0) < 3 ? 1 : 0;
      const sc = match + liked + 0.8 * friends + 0.3 * fresh + 0.15 * J(p.id);
      let why = "New on Paletto";
      const top = Math.max(match, liked, friends);
      if(top > 0.01) why = top === liked ? "You liked their work" : (top === friends ? "Followed by people you follow" : "Matches art you like");
      return {p, sc, why};
    }).sort((a, b) => b.sc - a.sc);
  }

  return {signals, loadCo, forYou, related, artists};
})();