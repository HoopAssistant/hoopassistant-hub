/* Personnel: one editable card per player of a rival team, filled from the league data. Notes stay in this browser. */
window.HUB.V2s.push(function (K) {
  const { esc, H, card, head } = K, RL = H.R, RX = H.real, V = H.v2;
  const { f1, f0 } = V;
  const CODE = /^\w{1,8}$/, KEY = "sbk_pers", PID = /^[\w.\-]{1,30}$/;
  const nmT = c => (RX.teams[c] || {}).name || c;
  const cut = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, n);

  const all = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; } };
  const get = code => { const s = all()[code]; return s && typeof s === "object" ? { on: !!s.on, ord: Array.isArray(s.ord) ? s.ord.filter(x => PID.test(x)) : [], p: s.p && typeof s.p === "object" ? s.p : {}, man: Array.isArray(s.man) ? s.man.slice(0, 20) : [] } : { on: false, ord: [], p: {}, man: [] }; };
  const put = (code, s) => { const o = all(); o[code] = s; return save(o); };
  const info = (s, id) => { const v = s.p[id]; return v && typeof v === "object" ? v : {}; };
  const setf = (s, id, k, v) => { if (!s.p[id] || typeof s.p[id] !== "object") s.p[id] = {}; s.p[id][k] = v; };

  // players in saved order: league players first by order, then the rest by minutes, then manual players
  const build = code => {
    const s = get(code), pl = RL.players(code).slice().sort((a, b) => b.min - a.min), byId = {};
    pl.forEach(p => { byId[String(p.pid)] = { id: String(p.pid), auto: true, p }; });
    s.man.forEach(m => { if (m && PID.test(m.id)) byId[m.id] = { id: m.id, auto: false, m }; });
    const out = []; s.ord.forEach(id => { if (byId[id]) { out.push(byId[id]); delete byId[id]; } });
    pl.forEach(p => { const id = String(p.pid); if (byId[id]) { out.push(byId[id]); delete byId[id]; } });
    Object.keys(byId).forEach(id => out.push(byId[id]));
    return { s, items: out };
  };
  const fld = (it, s) => { const i = info(s, it.id), p = it.p || {}, m = it.m || {};
    return { num: it.auto ? p.num : m.num, name: it.auto ? p.name : m.name, pos: i.pos != null ? i.pos : (it.auto ? p.pos : m.pos), ht: i.ht || "", yr: i.yr || "", on: i.off ? 0 : 1, st: i.st ? 1 : 0, color: i.color || "", must: i.must || "" }; };
  const stat = it => { const p = it.p; if (!p) return null; const r = (a, b) => f0(a) + "/" + f0(b);
    return [["GP", f0(p.gp)], ["MIN", f1(p.min)], ["PTS", f1(p.pts)], ["FG", r(p.fgm, p.fga)], ["FG%", p.fga ? f0(p.fgp) : "-"], ["3P", r(p.tpm, p.tpa)], ["3P%", p.tpa ? f0(p.tpp) : "-"], ["FT", r(p.ftm, p.fta)], ["FT%", p.fta ? f0(p.ftp) : "-"], ["REB", f1(p.reb)], ["AST", f1(p.ast)], ["TO", f1(p.to)], ["STL", f1(p.stl)]]; };

  const cardH = (code, it, k, n, s) => { const f = fld(it, s), st = stat(it), id = esc(it.id);
    return `<div class="pers ${f.on ? "" : "off"}" data-id="${id}"><div class="phd"><b class="pnum">${it.auto ? esc(f.num) : `<input class="pin" data-chg="persf" data-k="num" data-c="${esc(code)}" data-id="${id}" value="${esc(f.num)}" maxlength="3" aria-label="Number" size="3">`}</b>
      <div class="pnm">${it.auto ? `<b>${esc(f.name)}</b>` : `<input class="pin" data-chg="persf" data-k="name" data-c="${esc(code)}" data-id="${id}" value="${esc(f.name)}" maxlength="40" aria-label="Name" placeholder="Name">`}
        <div class="pmeta"><label>Pos <input class="pin" data-chg="persf" data-k="pos" data-c="${esc(code)}" data-id="${id}" value="${esc(f.pos)}" maxlength="6" size="4"></label><label>Ht <input class="pin" data-chg="persf" data-k="ht" data-c="${esc(code)}" data-id="${id}" value="${esc(f.ht)}" maxlength="8" size="5" placeholder="5-9"></label><label>Yr <input class="pin" data-chg="persf" data-k="yr" data-c="${esc(code)}" data-id="${id}" value="${esc(f.yr)}" maxlength="12" size="6" placeholder="SR"></label>
        <label><input type="checkbox" data-chg="persf" data-k="st" data-c="${esc(code)}" data-id="${id}" ${f.st ? "checked" : ""}> Starter</label><label><input type="checkbox" data-chg="persf" data-k="on" data-c="${esc(code)}" data-id="${id}" ${f.on ? "checked" : ""}> Active</label></div></div>
      <div class="pmv"><button class="mbtn" data-act="persmv" data-c="${esc(code)}" data-id="${id}" data-d="-1" aria-label="Move up"${k === 0 ? " disabled" : ""}>▲</button><button class="mbtn" data-act="persmv" data-c="${esc(code)}" data-id="${id}" data-d="1" aria-label="Move down"${k === n - 1 ? " disabled" : ""}>▼</button>${it.auto ? "" : `<button class="mbtn" data-act="persdel" data-c="${esc(code)}" data-id="${id}" aria-label="Remove player">✕</button>`}<button class="mbtn" data-act="perspng" data-c="${esc(code)}" data-id="${id}">PNG</button></div></div>
      ${st ? `<table class="dense pst"><tr>${st.map(x => `<th class="n">${x[0]}</th>`).join("")}</tr><tr>${st.map(x => `<td class="n">${x[1]}</td>`).join("")}</tr></table>` : `<p class="wm">Manual player: no league stats.</p>`}
      <div class="pnotes"><label>Color<textarea data-chg="persf" data-k="color" data-c="${esc(code)}" data-id="${id}" maxlength="600" rows="3" placeholder="How she plays">${esc(f.color)}</textarea></label><label>We must<textarea data-chg="persf" data-k="must" data-c="${esc(code)}" data-id="${id}" maxlength="600" rows="3" placeholder="What we must do against her">${esc(f.must)}</textarea></label></div></div>`; };

  const personnel = code => {
    if (!CODE.test(code || "") || !RX.teams[code]) return head("pre", "Personnel", `<a class="btn" href="#/pre">‹ Back</a>`) + `<div class="sb"><h2>Team not found</h2><p><a class="lnk" href="#/pre">Back to Pre Game</a></p></div>`;
    const { s, items } = build(code), nav = `<a class="btn" href="#/team/${esc(code)}">‹ ${esc(nmT(code))}</a>`;
    if (!s.on) return head("pre", "Personnel · " + esc(nmT(code)), nav) + card("Automate personnel", `<p>Create one card per player of <b>${esc(nmT(code))}</b> with the stats from the league data. Then add her details, a short Color note and a We must note.</p><p><button class="mbtn p" data-act="persauto" data-c="${esc(code)}">Automate personnel</button> <button class="mbtn" data-act="persadd" data-c="${esc(code)}">Add manual player</button></p><p class="wm">${RL.players(code).length} players found. The top five by minutes are marked as starters, you can change that.</p>`, "scrape");
    const act = items.filter(it => fld(it, s).on);
    const tools = `<div class="pgnav">${nav}<button class="mbtn p" data-act="perspng" data-c="${esc(code)}" data-id="all">Export PNG (${act.length} players)</button><button class="mbtn" data-act="persadd" data-c="${esc(code)}">Add manual player</button><button class="mbtn" data-act="persauto" data-c="${esc(code)}">Run stat update</button><button class="mbtn" data-act="clprint">Print or save as PDF</button></div>`;
    const stN = items.filter(it => fld(it, s).st).length;
    return head("pre", "Personnel · " + esc(nmT(code)), "") + tools + `<p class="note">${items.length} players · ${stN} starters. Notes save as you type, in this browser. Include them in the Backup to keep a copy.</p><div class="persgrid">${items.map((it, k) => cardH(code, it, k, items.length, s)).join("")}</div>`;
  };

  // ---------- actions
  const okc = el => CODE.test(el.dataset.c || "") && RX.teams[el.dataset.c];
  H.acts.persauto = el => { if (!okc(el)) return false; const code = el.dataset.c, s = get(code), first = !s.on; s.on = true; const pl = RL.players(code).slice().sort((a, b) => b.min - a.min);
    if (first) { s.ord = pl.map(p => String(p.pid)); pl.slice(0, 5).forEach(p => setf(s, String(p.pid), "st", 1)); } put(code, s); return "render"; };
  H.acts.persadd = el => { if (!okc(el)) return false; const code = el.dataset.c, s = get(code); if (s.man.length >= 20) return false; s.on = true; const id = "m" + Date.now().toString(36); s.man.push({ id, num: "", name: "New player", pos: "" }); s.ord.push(id); put(code, s); return "render"; };
  H.acts.persdel = el => { if (!okc(el) || !PID.test(el.dataset.id || "")) return false; const code = el.dataset.c, id = el.dataset.id, s = get(code); s.man = s.man.filter(m => m.id !== id); s.ord = s.ord.filter(x => x !== id); delete s.p[id]; put(code, s); return "render"; };
  H.acts.persmv = el => { if (!okc(el) || !PID.test(el.dataset.id || "")) return false; const code = el.dataset.c, d = +el.dataset.d === -1 ? -1 : 1, { s, items } = build(code), ids = items.map(it => it.id), i = ids.indexOf(el.dataset.id), j = i + d; if (i < 0 || j < 0 || j >= ids.length) return false; [ids[i], ids[j]] = [ids[j], ids[i]]; s.ord = ids; put(code, s); return "render"; };
  H.inputs.persf = el => { const code = el.dataset.c, id = el.dataset.id, k = el.dataset.k; if (!CODE.test(code || "") || !PID.test(id || "")) return; const s = get(code);
    if (k === "on") setf(s, id, "off", el.checked ? 0 : 1);
    else if (k === "st") setf(s, id, "st", el.checked ? 1 : 0);
    else if (k === "num" || k === "name") { const m = s.man.find(x => x.id === id); if (m) m[k] = cut(el.value, k === "num" ? 3 : 40); }
    else if (k === "pos" || k === "ht" || k === "yr") setf(s, id, k, cut(el.value, k === "pos" ? 6 : k === "ht" ? 8 : 12));
    else if (k === "color" || k === "must") setf(s, id, k, cut(el.value, 600));
    else return;
    put(code, s); if (k === "on" || k === "st") K.render(); };

  // ---------- PNG export (canvas), one row per player
  const wrap = (x, text, w) => { const out = []; String(text || "").split(/\n/).forEach(par => { let line = ""; par.split(/\s+/).forEach(wd => { const t = line ? line + " " + wd : wd; if (x.measureText(t).width > w && line) { out.push(line); line = wd; } else line = t; }); out.push(line); }); return out; };
  const sheet = async (code, ids) => {
    try { await Promise.all([document.fonts.load('700 40px "Oswald"'), document.fonts.load('500 20px "IBM Plex Mono"')]); } catch (e) {}
    const { s, items } = build(code), list = items.filter(it => fld(it, s).on && (ids === "all" || it.id === ids)); if (!list.length) return null;
    const W = 1600, c0 = document.createElement("canvas").getContext("2d"); c0.font = "400 22px sans-serif";
    const rows = list.map(it => { const f = fld(it, s), a = wrap(c0, f.color, 440).slice(0, 5), b = wrap(c0, f.must, 440).slice(0, 5); return { it, f, a, b, h: (f.color || f.must) ? Math.max(170, 130 + (a.length + b.length) * 26 + 20) : 160 }; });
    const H0 = 150 + rows.reduce((t, r) => t + r.h, 0) + 70, c = document.createElement("canvas"); c.width = W; c.height = H0; const x = c.getContext("2d");
    x.fillStyle = "#f6f3ea"; x.fillRect(0, 0, W, H0); x.fillStyle = "#0e1a2b"; x.fillRect(0, 0, W, 110);
    x.textBaseline = "alphabetic"; x.fillStyle = "#fff"; x.font = '700 54px "Oswald"'; x.fillText(nmT(code).toUpperCase(), 50, 72); x.fillStyle = "#c9a227"; x.font = '500 22px "IBM Plex Mono"'; x.fillText(((H.club && H.club.short) || "HOOP") + " · PERSONNEL", 50, 98);
    let y = 130;
    rows.forEach(r => { const f = r.f, st = stat(r.it);
      x.fillStyle = "#fff"; x.fillRect(30, y, W - 60, r.h - 14); x.strokeStyle = "#d9d3c2"; x.strokeRect(30.5, y + .5, W - 61, r.h - 15);
      x.fillStyle = "#0e1a2b"; x.fillRect(30, y, 110, r.h - 14); x.fillStyle = "#e0c25a"; x.font = '700 56px "Oswald"'; x.textAlign = "center"; x.fillText(f.num ? "#" + f.num : "-", 85, y + 84); x.textAlign = "left";
      x.fillStyle = "#0e1a2b"; x.font = '700 38px "Oswald"'; x.fillText(String(f.name || "").toUpperCase(), 165, y + 48);
      x.font = '500 20px "IBM Plex Mono"'; x.fillStyle = "#5b6478"; x.fillText([f.pos, f.ht, f.yr, f.st ? "STARTER" : "BENCH"].filter(Boolean).join("  ·  "), 165, y + 78);
      if (st) { const cw = 68; st.forEach((q, i) => { const sx = 165 + i * cw; x.fillStyle = "#8a93a6"; x.font = '500 15px "IBM Plex Mono"'; x.fillText(q[0], sx, y + 108); x.fillStyle = "#0e1a2b"; x.font = '700 24px "Oswald"'; x.fillText(q[1], sx, y + 136); }); }
      const nx = 165 + 13 * 68 + 20; x.font = "400 22px sans-serif";
      if (nx + 300 < W && (f.color || f.must)) { x.fillStyle = "#2f5bd0"; x.font = '700 18px "Oswald"'; x.fillText("COLOR", nx, y + 34); x.fillStyle = "#1b2436"; x.font = "400 20px sans-serif"; r.a.forEach((l, i) => x.fillText(l, nx, y + 62 + i * 26));
        x.fillStyle = "#c4404a"; x.font = '700 18px "Oswald"'; x.fillText("WE MUST", nx, y + 62 + Math.max(r.a.length, 1) * 26 + 18); x.fillStyle = "#1b2436"; x.font = "400 20px sans-serif"; r.b.forEach((l, i) => x.fillText(l, nx, y + 62 + Math.max(r.a.length, 1) * 26 + 44 + i * 26)); }
      y += r.h; });
    x.fillStyle = "#8a93a6"; x.font = '500 18px "IBM Plex Mono"'; x.fillText("Source: league play by play. " + (H.brand ? H.brand.footer : "HoopAssistant"), 50, H0 - 26);
    return c; };
  H.acts.perspng = async el => { if (!okc(el)) return false; const id = el.dataset.id === "all" ? "all" : (PID.test(el.dataset.id || "") ? el.dataset.id : null); if (!id) return false;
    const c = await sheet(el.dataset.c, id); if (!c) return false; c.toBlob(b => { if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "personnel_" + el.dataset.c + (id === "all" ? "" : "_" + id) + ".png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, "image/png"); return false; };

  return { personnel };
});
