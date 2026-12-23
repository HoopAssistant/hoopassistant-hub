/* League player pages, watchlist, compare, player report, JPG covers, availability and attitude. Real data for the league; staff notes stay in this browser. */
window.HUB.V2s.push(function (K) {
  const { esc, H, card, kpi, head } = K, RL = H.R, RX = H.real, V = H.v2, A = V.arch;
  const { f1, f0 } = V;
  const KEYRE = /^\w{1,8}\.\w{1,16}$/;
  const num0 = v => (+v || 0);

  // ---------- one player from a key CODE.pid (any minutes), plus the league pool for percentiles
  const find = key => { if (!KEYRE.test(key || "")) return null; const [c, pid] = key.split("."); if (!RX.teams[c]) return null; const p = RL.players(c).find(x => String(x.pid) === pid); return p ? Object.assign(p, { tc: c, team: RX.teams[c].name, key }) : null; };
  const AU = p => p.fga + .44 * p.fta + p.to;
  const ts = p => p.fga + .44 * p.fta ? p.pts / (2 * (p.fga + .44 * p.fta)) * 100 : 0;
  // [label, getter, lower is better, qualifier]
  const M = [["Minutes", p => p.min], ["Points", p => p.pts], ["Rebounds", p => p.reb], ["Assists", p => p.ast], ["Steals", p => p.stl], ["Blocks", p => p.blk], ["Turnovers", p => p.to, 1], ["Efficiency", p => p.eff],
    ["FG%", p => p.fgp, 0, p => p.fga >= 3], ["3P%", p => p.tpp, 0, p => p.tpa >= 2], ["FT%", p => p.ftp, 0, p => p.fta >= 2], ["TS%", ts, 0, p => p.fga + .44 * p.fta >= 4], ["Possessions finished", AU]];
  let pool = null, sorted = null;
  const getPool = () => { if (!pool) { pool = K.leaders(); sorted = M.map(m => pool.filter(p => !m[3] || m[3](p)).map(m[1]).map(num0).sort((a, b) => a - b)); } return pool; };
  const pct = (i, p) => { getPool(); const m = M[i]; if (m[3] && !m[3](p)) return null; const a = sorted[i], v = num0(m[1](p)); let lo = 0, hi = a.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (a[mid] < v) lo = mid + 1; else hi = mid; } let le = lo; while (le < a.length && a[le] === v) le++; const r = Math.round(100 * (lo + (le - lo) / 2) / (a.length || 1)); return m[2] ? 100 - r : r; };
  const fmtv = (i, p) => { const m = M[i], v = m[1](p); return /%/.test(m[0]) ? f0(v) + "%" : f1(v); };
  const bar = (r) => `<div class="pbr"><i class="${r == null ? "" : r >= 75 ? "hi" : r <= 25 ? "lo" : ""}" style="width:${r == null ? 0 : Math.max(2, r)}%"></i></div>`;
  const pbars = p => `<div class="pbrs">${M.map((m, i) => { const r = pct(i, p); return `<div class="pbrow"><span>${m[0]}</span>${bar(r)}<b>${fmtv(i, p)}</b><em>${r == null ? "n/a" : r}</em></div>`; }).join("")}</div><p class="wm">Bar and small number: percentile among ${getPool().length} Champions League players with 8+ minutes per game (100 is best, for turnovers lower is better). Shooting percentages need a minimum of attempts.</p>`;

  // ---------- storage helpers
  const wGet = A.watchGet, wSet = a => { try { localStorage.setItem(A.WK, JSON.stringify(a.slice(0, 60))); return true; } catch (e) { return false; } };
  H.acts.wtoggle = el => { const k = el.dataset.k; if (!KEYRE.test(k || "")) return false; const w = wGet(), i = w.indexOf(k); if (i >= 0) w.splice(i, 1); else if (w.length < 60) w.push(k); wSet(w); return "render"; };
  const download = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const slug = s => String(s || "x").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "x";

  // ---------- JPG cover 1920 x 1080 for scouting videos: colour from the traffic light
  const COV = { r: "#a8322d", a: "#b8851c", g: "#2f6b4a" };
  const cover = async p => {
    try { await Promise.all([document.fonts.load('700 120px "Oswald"'), document.fonts.load('500 40px "IBM Plex Mono"')]); } catch (e) {}
    const c = document.createElement("canvas"); c.width = 1920; c.height = 1080; const x = c.getContext("2d"), pp = A.ppGet(p.tc + ":" + p.pid), sm = A.SEMS.find(s => s[0] === pp.s), a = A.archOf(p);
    x.fillStyle = COV[pp.s] || "#0e1a2b"; x.fillRect(0, 0, 1920, 1080);
    x.fillStyle = "rgba(255,255,255,.05)"; for (let i = -1080; i < 1920; i += 90) { x.beginPath(); x.moveTo(i, 1080); x.lineTo(i + 1080, 0); x.lineTo(i + 1130, 0); x.lineTo(i + 50, 1080); x.fill(); }
    x.textBaseline = "alphabetic"; x.fillStyle = "#fff"; x.font = '700 520px "Oswald"'; x.fillText("#" + String(p.num).slice(0, 3), 70, 560);
    const parts = String(p.name || "").trim().split(/\s+/), first = parts[0] || "", last = parts.slice(1).join(" ") || "";
    x.font = '500 54px "IBM Plex Mono"'; x.fillStyle = "rgba(255,255,255,.7)"; x.fillText(((H.club && H.club.short) || "HOOP") + " · SCOUTING", 80, 120);
    x.fillStyle = "#c9a227"; x.font = '700 70px "Oswald"'; x.fillText(String(p.team).toUpperCase(), 80, 720);
    x.fillStyle = "#fff"; x.font = '700 150px "Oswald"'; x.fillText(first.toUpperCase(), 80, 860); x.fillText((last || "").toUpperCase(), 80, 1000);
    x.font = '600 52px "Oswald"'; x.fillStyle = "rgba(255,255,255,.85)"; x.fillText(a.main[0] + (a.traits[0] ? "  ·  " + a.traits[0][0] : "") + "  ·  " + p.pos, 1020, 200);
    if (sm) { x.fillStyle = "#fff"; x.fillRect(1020, 235, 270, 76); x.fillStyle = COV[pp.s]; x.font = '700 50px "Oswald"'; x.fillText(sm[1].toUpperCase(), 1045, 290); }
    const st = [["PTS", f1(p.pts)], ["REB", f1(p.reb)], ["AST", f1(p.ast)], ["3P%", p.tpa >= 2 ? f0(p.tpp) : "–"], ["MIN", f1(p.min)]];
    st.forEach(([l, v], i) => { const X = 1020 + (i % 3) * 290, Y = 470 + Math.floor(i / 3) * 250; x.fillStyle = "rgba(0,0,0,.28)"; x.fillRect(X, Y, 260, 210); x.fillStyle = "#fff"; x.font = '700 120px "Oswald"'; x.fillText(v, X + 24, Y + 128); x.font = '500 38px "IBM Plex Mono"'; x.fillStyle = "rgba(255,255,255,.75)"; x.fillText(l, X + 24, Y + 182); });
    x.font = '500 32px "IBM Plex Mono"'; x.fillStyle = "rgba(255,255,255,.6)"; x.fillText(p.gp + (p.gp === 1 ? " game" : " games") + " · averages · Champions League", 1020, 1020);
    return new Promise(res => c.toBlob(b => res(b), "image/jpeg", .92));
  };
  const crcT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u => { let c = -1; for (let i = 0; i < u.length; i++) c = crcT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const zip = files => { const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    files.forEach(f => { const nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length, lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(12, 0x21, true); lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(lh.buffer), nm, f.data);
      const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(14, 0x21, true); ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
      cen.push(new Uint8Array(ch.buffer), nm); off += 30 + nm.length + sz; });
    const cl = cen.reduce((s, a) => s + a.length, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cl, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...cen, new Uint8Array(end.buffer)], { type: "application/zip" }); };
  H.acts.cover = async el => { const p = find(el.dataset.k); if (!p) return false; const old = el.textContent; el.textContent = "Making cover..."; try { const b = await cover(p); if (b) download(b, "cover_" + slug(p.name) + ".jpg"); } catch (e) {} el.textContent = old; return false; };
  H.acts.coverall = async el => { const code = el.dataset.k; if (!RX.teams[code]) return false; const old = el.textContent; el.textContent = "Making covers..."; try {
    const pl = RL.players(code).filter(p => p.min >= 3).sort((a, b) => b.pts - a.pts).slice(0, 14).map(p => Object.assign(p, { tc: code, team: RX.teams[code].name })), files = [];
    for (const p of pl) { const b = await cover(p); if (b) files.push({ name: slug(p.num) + "_" + slug(p.name) + ".jpg", data: new Uint8Array(await b.arrayBuffer()) }); }
    if (files.length) download(zip(files), "covers_" + slug(RX.teams[code].name) + ".zip"); } catch (e) {} el.textContent = old; return false; };
  V.cover = { cover, zip };

  // ---------- league player page
  const staffBox = p => { const key = p.tc + ":" + p.pid, pp = A.ppGet(key);
    return `<div class="ppn wide"><div class="semaf" role="group" aria-label="Priority for ${esc(p.name)}">${A.SEMS.map(([v, l, c]) => `<button type="button" data-act="ppsem" data-k="${key}" data-v="${v}" style="--c:${c}" aria-pressed="${pp.s === v}">${l}</button>`).join("")}</div>
      <label class="fl">Observed on video<textarea class="inp" data-chg="ppvid" data-k="${key}" rows="3" maxlength="600" placeholder="Strong hand, how he finishes, what he does after a screen">${esc(pp.v || "")}</textarea></label>
      <label class="fl">What we do against him<textarea class="inp" data-chg="pptxt" data-k="${key}" rows="3" maxlength="400" placeholder="Plan for this player">${esc(pp.t || "")}</textarea></label></div>`; };
  const onoffCard = p => { const U = (RX.lineups || []).filter(u => u[0] === p.tc); if (!U.length) return ""; let s = 0, f = 0, a = 0, ts = 0, tf = 0, ta = 0, n = 0;
    U.forEach(u => { ts += u[2]; tf += u[3]; ta += u[4]; if (u[1].indexOf(p.pid) >= 0) { s += u[2]; f += u[3]; a += u[4]; n++; } });
    if (s < 600) return card("On court · team net points per 40 minutes", `<p class="wm">Under 10 minutes in tracked five man units, too small a sample to read.</p>`, "scrape");
    const on = (f - a) / s * 2400, offS = ts - s, off = offS > 120 ? ((tf - f) - (ta - a)) / offS * 2400 : null, d = off == null ? null : on - off, sg = v => (v > 0 ? "+" : "") + f1(v), mm = x => Math.floor(x / 60) + ":" + String(Math.round(x % 60)).padStart(2, "0");
    return card("On court · team net points per 40 minutes", `<div class="grid g4">${kpi("With him", sg(on))}${kpi("Without him", off == null ? "n/a" : sg(off))}${kpi("Difference", d == null ? "n/a" : sg(d))}${kpi("Minutes in units", mm(s))}</div><p class="wm">${d == null ? "" : d >= 0 ? "The team scores better with him on the floor." : "The team does better when he sits."} Based on ${n} five man units from the play by play. Read it with care: it also reflects teammates and opponents.</p>`, "scrape"); };
  const gameLogCard = p => { const G = {}; RX.games.forEach(g => { G[g.id] = g; }); const rows = (p.log || []).map(r => ({ r, g: G[r[0]] })).filter(x => x.g).sort((a, b) => a.g.date < b.g.date ? -1 : 1);
    if (!rows.length) return ""; const pts = rows.map(x => x.r[4]);
    return card("Game log", `${rows.length > 2 ? `<p class="mut">Points by game ${K.spark(pts)}</p>` : ""}<div class="tscroll"><table class="dense"><tr><th>DATE</th><th>OPPONENT</th><th class="n">MIN</th><th class="n">PTS</th><th class="n">REB</th><th class="n">AST</th><th class="n">FG</th><th class="n">3P</th><th class="n">EFF</th></tr>${rows.map(({ r, g }) => { const opp = g.a === p.tc ? g.b : g.a, home = g.a === p.tc; return `<tr><td>${esc(g.date)}</td><td>${home ? "vs" : "@"} ${esc((RX.teams[opp] || {}).name || opp)}</td><td class="n">${Math.round(r[3] / 60)}</td><td class="n"><b>${r[4]}</b></td><td class="n">${r[11] + r[12]}</td><td class="n">${r[13]}</td><td class="n">${r[5]}/${r[6]}</td><td class="n">${r[7]}/${r[8]}</td><td class="n">${r[20] == null ? "·" : r[20]}</td></tr>`; }).join("")}</table></div>`, "scrape"); };
  const similarCard = p => { getPool(); if (!A.archOf(p).ok && p.min < 8) return ""; const me = M.map((m, i) => pct(i, p)); if (me.filter(v => v != null).length < 8) return "";
    const R = pool.filter(q => q.pid !== p.pid || q.tc !== p.tc).map(q => { let s = 0, n = 0; M.forEach((m, i) => { const a = me[i], b = pct(i, q); if (a == null || b == null) return; s += (a - b) * (a - b); n++; }); return n >= 8 ? { q, d: Math.sqrt(s / n) } : null; }).filter(Boolean).sort((a, b) => a.d - b.d).slice(0, 5);
    if (!R.length) return ""; return card("Similar players in the league", `<table class="dense"><tr><th>PLAYER</th><th>TEAM</th><th>PROFILE</th><th class="n">MATCH</th><th class="n">PTS</th><th class="n">REB</th><th class="n">AST</th></tr>${R.map(({ q, d }) => `<tr class="click" data-href="#/lp/${q.tc}.${q.pid}"><td><a class="lnk" href="#/lp/${q.tc}.${q.pid}"><b>${esc(q.name)}</b></a></td><td>${esc(q.team)}</td><td>${A.archTag(q, true)}</td><td class="n"><b>${Math.max(0, Math.round(100 - d))}%</b></td><td class="n">${f1(q.pts)}</td><td class="n">${f1(q.reb)}</td><td class="n">${f1(q.ast)}</td></tr>`).join("")}</table><p class="wm">Compared on the 13 percentiles above. Useful to find a replacement, a similar scouting target, or a player to use as a model.</p>`, "scrape"); };
  const lp = key => { const p = find(key); if (!p) return ""; const sh = RL.shots({ team: p.tc, pid: p.pid }), a = A.archOf(p), wl = wGet().includes(p.key), org = (RX.teams[p.tc] || {}).org;
    const btns = `<a class="btn" data-act="wtoggle" data-k="${p.key}" tabindex="0" role="button">${wl ? "★ In watchlist" : "☆ Add to watchlist"}</a><a class="btn" href="#/compare/${p.key}">Compare</a><a class="btn" href="#/lpr/${p.key}">Report (PDF)</a><a class="btn" data-act="cover" data-k="${p.key}" tabindex="0" role="button">Cover JPG</a>`;
    return head("league", `#${esc(p.num)} ${esc(p.name)}`, btns) + `<div class="ctrl">${V.logo(org, "l")}<b><a class="lnk" href="#/team/${p.tc}">${esc(p.team)}</a> · ${esc(p.pos)}</b><span>${A.archTag(p, true)}</span><span class="mut">${p.gp} ${p.gp === 1 ? "game" : "games"} · per game</span></div>
      ${a.ok ? "" : `<p class="wm">Under 12 minutes per game, so no profile is assigned.</p>`}
      <div class="grid g5">${kpi("Points", f1(p.pts))}${kpi("Rebounds", f1(p.reb))}${kpi("Assists", f1(p.ast))}${kpi("Efficiency", f1(p.eff))}${kpi("Minutes", f1(p.min))}</div>
      ${card("Percentiles · where he ranks in the league", pbars(p), "scrape")}
      ${onoffCard(p)}
      ${card("Shot chart", sh.length ? `<div class="grid g2" style="align-items:start"><div>${V.courtHeat(RL.bins(sh))}</div><div>${K.zoneTbl(sh)}</div></div>` : `<p class="wm">No shots charted for this player yet.</p>`, "scrape", "", sh.length + " shots")}
      ${gameLogCard(p)}
      ${similarCard(p)}
      ${card("Staff notes · stored in this browser", staffBox(p), "")}`; };

  // ---------- watchlist
  const watch = () => { const w = wGet().map(find).filter(Boolean), keys = w.map(p => p.key);
    const rows = w.map(p => { const pp = A.ppGet(p.tc + ":" + p.pid), sm = A.SEMS.find(s => s[0] === pp.s); return `<tr class="click" data-href="#/lp/${p.key}"><td><a data-act="wtoggle" data-k="${p.key}" tabindex="0" role="button" class="wst" aria-label="Remove ${esc(p.name)}">★</a></td><td><b>${esc(p.name)}</b><br><small class="mut">${esc(p.team)} · ${esc(p.pos)}</small></td><td>${A.archTag(p, false)}</td><td class="n">${f1(p.min)}</td><td class="n"><b>${f1(p.pts)}</b><span class="pcn">${pct(1, p)}</span></td><td class="n">${f1(p.reb)}<span class="pcn">${pct(2, p)}</span></td><td class="n">${f1(p.ast)}<span class="pcn">${pct(3, p)}</span></td><td class="n">${f1(p.eff)}<span class="pcn">${pct(7, p)}</span></td><td>${sm ? `<i class="sdot" style="background:${sm[2]}"></i> ${sm[1]}` : ""}</td><td><a class="lnk" href="#/compare/${p.key}">Compare</a></td></tr>`; }).join("");
    return head("league", "Watchlist", `<a class="btn" href="#/league">‹ League</a>`) + card("Players you follow", w.length ? `<div class="tscroll"><table class="dense"><tr><th><span class="vh">Remove</span></th><th>Player</th><th>Profile</th><th class="n">MIN</th><th class="n">PTS</th><th class="n">REB</th><th class="n">AST</th><th class="n">EFF</th><th>Priority</th><th></th></tr>${rows}</table></div><p class="wm">Small number: percentile in the league. Stored in this browser and included in the backup.${keys.length >= 60 ? " The list is full (60)." : ""}</p>` : `<p class="wm">Nothing here yet. In <a class="lnk" href="#/league">League</a>, click the star next to a player to follow him.</p>`, "") ; };

  // ---------- compare two players
  H.inputs.cmpa = el => { const a = String(el.value), b = (location.hash.split("/")[3] || ""); if (KEYRE.test(a)) location.hash = "#/compare/" + a + (KEYRE.test(b) ? "/" + b : ""); };
  H.inputs.cmpb = el => { const b = String(el.value), a = (location.hash.split("/")[2] || ""); if (KEYRE.test(b)) location.hash = "#/compare/" + (KEYRE.test(a) ? a : b) + (KEYRE.test(a) ? "/" + b : ""); };
  const compare = (ka, kb) => { const pa = find(ka), pb = find(kb), opts = sel => `<option value="">Choose a player</option>` + RL.all.slice().sort((x, y) => RX.teams[x].name < RX.teams[y].name ? -1 : 1).map(c => `<optgroup label="${esc(RX.teams[c].name)}">${RL.players(c).filter(p => p.min >= 8).sort((x, y) => y.pts - x.pts).map(p => `<option value="${c}.${p.pid}" ${sel === c + "." + p.pid ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</optgroup>`).join("");
    const body = pa && pb ? `<div class="cmpt"><div class="cmph"><span></span>${[pa, pb].map(p => `<div><b><a class="lnk" href="#/lp/${p.key}">${esc(p.name)}</a></b><small class="mut">${esc(p.team)} · ${esc(p.pos)}</small><div>${A.archTag(p, true)}</div></div>`).join("")}</div>
      ${M.map((m, i) => { const ra = pct(i, pa), rb = pct(i, pb), va = num0(m[1](pa)), vb = num0(m[1](pb)), better = va === vb || (M[i][3] && (ra == null || rb == null)) ? 0 : ((va > vb) !== !!m[2]) ? 1 : 2; return `<div class="cmpr"><span>${m[0]}</span>${[[pa, ra, 1], [pb, rb, 2]].map(([p, r, n]) => `<div class="${better === n ? "win" : ""}"><b>${fmtv(i, p)}</b>${bar(r)}<em>${r == null ? "n/a" : r}</em></div>`).join("")}</div>`; }).join("")}</div><p class="wm">Highlighted: the better number. Bar and small number: percentile among league players with 8+ minutes per game.</p>` : `<p class="wm">Pick two players to see them side by side.</p>`;
    return head("league", "Compare players", `<a class="btn" href="#/league">‹ League</a><a class="btn" href="#/watch">Watchlist</a>`) + card("Side by side", `<div class="cmpsel"><label>Player A<select class="inp" data-chg="cmpa" aria-label="Player A">${opts(ka)}</select></label><label>Player B<select class="inp" data-chg="cmpb" aria-label="Player B">${opts(kb)}</select></label></div>` + body, "scrape"); };

  // ---------- one page player report (print / PDF)
  const lpr = key => { const p = find(key); if (!p) return `<div class="sb"><h2>Report not available</h2><p><a class="lnk" href="#/league">Back to League</a></p></div>`;
    const sh = RL.shots({ team: p.tc, pid: p.pid }), z = RL.zones(sh), a = A.archOf(p), pp = A.ppGet(p.tc + ":" + p.pid), sm = A.SEMS.find(s => s[0] === pp.s), d = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const kt = `<table class="rt"><tr><th>Per game</th><th class="n">Value</th></tr>${[["Minutes", f1(p.min)], ["Points", f1(p.pts)], ["Rebounds", f1(p.reb)], ["Assists", f1(p.ast)], ["Steals", f1(p.stl)], ["Blocks", f1(p.blk)], ["Turnovers", f1(p.to)], ["Efficiency", f1(p.eff)], ["FG%", p.fga >= 1 ? f0(p.fgp) + "%" : "–"], ["3P%", p.tpa >= 1 ? f0(p.tpp) + "% on " + f1(p.tpa) : "–"], ["FT%", p.fta >= 1 ? f0(p.ftp) + "% on " + f1(p.fta) : "–"]].map(([l, v]) => `<tr><td>${l}</td><td class="n">${v}</td></tr>`).join("")}</table>`;
    const pt = `<table class="rt"><tr><th>Metric</th><th class="n">Value</th><th class="bw"></th><th class="n">Pctl</th></tr>${M.map((m, i) => { const r = pct(i, p); return `<tr><td>${m[0]}</td><td class="n">${fmtv(i, p)}</td><td class="bw"><span class="rbar ${r != null && r <= 25 ? "d" : "o"}"><i style="width:${r == null ? 0 : r}%"></i></span></td><td class="n">${r == null ? "–" : r}</td></tr>`; }).join("")}</table>`;
    const zt = sh.length ? `<table class="rt"><tr><th>Where he shoots</th><th class="n">Share</th></tr><tr><td>Rim and paint</td><td class="n">${f0(z[0])}%</td></tr><tr><td>Midrange</td><td class="n">${f0(z[1])}%</td></tr><tr><td>Three point</td><td class="n">${f0(z[2])}%</td></tr></table><p class="note">${sh.length} shots charted.</p>` : `<p class="note">No shots charted yet.</p>`;
    const art = `<article class="rep" aria-label="Player report"><header class="rhd"><div><small>${esc(H.club.name)} · PLAYER REPORT</small><h1>#${esc(p.num)} ${esc(p.name)}</h1><p>${esc(p.team)} · ${esc(p.pos)} · ${p.gp} ${p.gp === 1 ? "game" : "games"} · ${esc(d)}</p></div><div class="rbrand"><b>${esc(H.club.short)}</b></div></header>
      <section><h3 class="rh n">Profile</h3><p class="rpro">${A.archTag(p, true)} ${sm ? `<i class="sdot" style="background:${sm[2]}"></i> <b>${sm[1]}</b>` : ""}</p>${a.ok ? "" : `<p class="note">Under 12 minutes per game, so no profile is assigned.</p>`}</section>
      <section class="rcols"><div><h3 class="rh o">Numbers</h3>${kt}</div><div><h3 class="rh d">League percentiles</h3>${pt}</div></section>
      <section class="rcols"><div><h3 class="rh n">Shot zones</h3>${zt}</div><div><h3 class="rh n">Staff notes</h3>${pp.v || pp.t ? `${pp.v ? `<p><b>On video:</b> ${esc(pp.v)}</p>` : ""}${pp.t ? `<p><b>Plan:</b> ${esc(pp.t)}</p>` : ""}` : `<p class="note">No notes yet.</p>`}</div></section>
      <footer class="rft"><span>${esc(H.brand ? H.brand.footer : "HoopAssistant")} · Scouting and video analytics</span><span>Source: FIBA Basketball Champions League play by play. A first read with few games.</span></footer></article>`;
    return `<div class="rtool"><a class="btn" href="#/lp/${p.key}">‹ Player</a><button class="mbtn p" data-act="clprint">Print or save as PDF</button><span class="note">In the print window choose "Save as PDF". Turn off headers and footers for the cleanest page.</span></div>` + art; };

  // ---------- availability and attitude of our own roster
  const AVK = "sbk_avail", ATK = "sbk_att", ASP = [["a", "Attitude"], ["c", "Takes coaching"], ["b", "Body language"], ["t", "Teammates"], ["s", "Staff"]];
  const idOk = id => /^[\w.\-]{1,20}$/.test(id || "") && H.roster.some(p => String(p.id) === String(id));
  const rd = k => { try { const v = JSON.parse(localStorage.getItem(k)); return v; } catch (e) { return null; } };
  const avGet = () => { const v = rd(AVK); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; };
  const atGet = () => { const v = rd(ATK); return Array.isArray(v) ? v.filter(x => x && idOk(x.p) && /^\d{4}-\d{2}-\d{2}$/.test(x.d || "") && x.v && typeof x.v === "object").slice(-400) : []; };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const AVL = { a: "Available", l: "Limited", o: "Out" };
  H.avail = id => { const x = avGet()[id]; return x && AVL[x.s] ? x : null; };
  H.availDot = id => { const x = H.avail(id); return x && x.s !== "a" ? ` <i class="adot ${x.s}" title="${AVL[x.s]}${x.n ? ": " + esc(x.n) : ""}"></i>` : ""; };
  const avSet = (id, patch) => { if (!idOk(id)) return; const all = avGet(), cur = Object.assign({}, all[id] || {}, patch); if ((!cur.s || cur.s === "a") && !cur.n && !cur.r) delete all[id]; else all[id] = cur; put(AVK, all); };
  H.inputs.avst = el => { const v = String(el.value); if (/^[alo]$/.test(v)) { avSet(el.dataset.k, { s: v }); K.render(); } };
  H.inputs.avn = el => { avSet(el.dataset.k, { n: String(el.value).slice(0, 120) }); };
  H.inputs.avr = el => { const v = String(el.value); avSet(el.dataset.k, { r: /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "" }); };
  H.acts.attadd = () => { const g = id => document.getElementById(id), p = g("at-p") && g("at-p").value, d = g("at-d") && g("at-d").value; if (!idOk(p) || !/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return false; const v = {}; ASP.forEach(([k]) => { const n = Math.round(+(g("at-" + k) || {}).value); v[k] = n >= 1 && n <= 10 ? n : 5; });
    const all = atGet(); all.push({ p, d, v }); put(ATK, all.slice(-400)); return "render"; };
  H.acts.attdel = el => { const i = +el.dataset.i, all = atGet(); if (!(i >= 0 && i < all.length)) return false; all.splice(i, 1); put(ATK, all); return "render"; };
  const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const staff = () => { const av = avGet(), at = atGet(), R = H.roster.slice(), cls = v => v >= 7 ? "g" : v >= 5 ? "a" : "r";
    const avTab = `<div class="tscroll"><table class="dense"><tr><th>PLAYER</th><th>STATUS</th><th>INJURY OR NOTE</th><th>EXPECTED BACK</th></tr>${R.map(p => { const x = av[p.id] || {}; return `<tr><td><b>${esc(p.name)}</b> <small class="mut">${esc(p.pos)}</small></td><td><select class="inp" data-chg="avst" data-k="${esc(p.id)}" aria-label="Status of ${esc(p.name)}">${Object.entries(AVL).map(([k, l]) => `<option value="${k}" ${(x.s || "a") === k ? "selected" : ""}>${l}</option>`).join("")}</select></td><td><input class="inp" data-chg="avn" data-k="${esc(p.id)}" maxlength="120" value="${esc(x.n || "")}" aria-label="Note for ${esc(p.name)}" placeholder="Ankle sprain, load management"></td><td><input class="inp" type="date" data-chg="avr" data-k="${esc(p.id)}" value="${esc(x.r || "")}" aria-label="Expected back ${esc(p.name)}"></td></tr>`; }).join("")}</table></div><p class="wm">A dot shows next to the name in the Dashboard roster when a player is limited or out.</p>`;
    const by = {}; at.forEach(r => { (by[r.p] = by[r.p] || []).push(r); });
    const sum = `<div class="tscroll"><table class="dense"><tr><th>PLAYER</th><th class="n">SESSIONS</th>${ASP.map(a => `<th class="n">${a[1].toUpperCase()}</th>`).join("")}<th class="n">AVERAGE</th></tr>${R.filter(p => by[p.id]).map(p => { const L = by[p.id], m = k => L.reduce((s, r) => s + (+r.v[k] || 0), 0) / L.length, tot = ASP.reduce((s, a) => s + m(a[0]), 0) / ASP.length; return `<tr><td><b>${esc(p.name)}</b></td><td class="n">${L.length}</td>${ASP.map(a => `<td class="n">${f1(m(a[0]))}</td>`).join("")}<td class="n"><span class="hc att ${cls(tot)}">${f1(tot)}</span></td></tr>`; }).join("") || `<tr><td colspan="${ASP.length + 3}">No ratings yet.</td></tr>`}</table></div>`;
    const form = `<div class="atf"><label>Date<input class="inp" id="at-d" type="date" value="${today()}"></label><label>Player<select class="inp" id="at-p">${R.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select></label>${ASP.map(([k, l]) => `<label>${l}<input id="at-${k}" type="range" min="1" max="10" value="7"></label>`).join("")}<button class="mbtn p" data-act="attadd">Save rating</button></div><p class="wm">1 to 10 for each aspect. Seen in training or games by the staff.</p>`;
    const log = at.slice(-12).reverse().map((r, j) => { const i = at.length - 1 - j, p = H.roster.find(x => String(x.id) === String(r.p)); return `<tr><td>${esc(r.d)}</td><td>${esc(p ? p.name : "")}</td>${ASP.map(a => `<td class="n">${esc(r.v[a[0]])}</td>`).join("")}<td><a class="lnk" data-act="attdel" data-i="${i}" tabindex="0" role="button">Remove</a></td></tr>`; }).join("");
    return head("dev", "Availability and attitude", `<a class="btn" href="#/dev">‹ Player Development</a>`) + card("Availability · who can play", avTab, "") + card("Attitude · staff ratings", form + sum + (log ? `<h3 class="sh" style="margin-top:14px">Latest ratings</h3><table class="dense"><tr><th>DATE</th><th>PLAYER</th>${ASP.map(a => `<th class="n">${a[1].toUpperCase()}</th>`).join("")}<th></th></tr>${log}</table>` : ""), ""); };

  V.staffData = { avGet, atGet };
  return { lp, watch, compare, lpr, staff };
});
