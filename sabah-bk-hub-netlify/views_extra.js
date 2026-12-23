/* Weekly report, similar teams, presentation mode. */
window.HUB.V2s.push(function (K) {
  const { esc, H, card, kpi, head } = K, RL = H.R, RX = H.real, V = H.v2;
  const { f1 } = V;
  const CODE = /^\w{1,8}$/, nmT = c => (RX.teams[c] || {}).name || c;
  const me = () => (RX.teams.SAB ? "SAB" : (H.teams.find(t => t.id === "SBK") || {}).id);

  // ---------- weekly report: one printable page
  const weekly = () => { const SD = V.staffData || {}, av = SD.avGet ? SD.avGet() : {}, code = "SAB", gs = RX.games.filter(g => (g.a === code || g.b === code) && g.sa != null).sort((a, b) => a.date < b.date ? -1 : 1), last = gs[gs.length - 1];
    let lastH = `<p class="wm">No finished game yet.</p>`;
    if (last) { const home = last.a === code, us = home ? last.sa : last.sb, th = home ? last.sb : last.sa, opp = home ? last.b : last.a;
      const top = RL.players(code).map(p => ({ p, r: p.log.find(r => r[0] === last.id) })).filter(x => x.r).sort((x, y) => y.r[4] - x.r[4]).slice(0, 3);
      lastH = `<p><b>${us > th ? "W" : "L"} ${us} to ${th}</b> ${home ? "vs" : "at"} ${esc(nmT(opp))} · ${esc(last.date)} · <a href="#/gamerep/${esc(last.id)}">Full game report</a></p><ul class="rls">${top.map(({ p, r }) => `<li>${esc(p.name)}: ${r[4]} pts, ${r[11] + r[12]} reb, ${r[13]} ast</li>`).join("")}</ul>`; }
    const nr = V.nextRival && V.nextRival(), plan = nr && V.gpPlan ? V.gpPlan(nr) : null, L = RL.league(), lim = H.roster.filter(p => av[p.id] && (av[p.id].s === "l" || av[p.id].s === "o"));
    const rivalH = nr && RX.teams[nr] ? `<p><b>${esc(nmT(nr))}</b>${L[nr] ? ` · ORTG ${f1(L[nr].ortg)}, DRTG ${f1(L[nr].drtg)}, pace ${f1(L[nr].pace)}` : ""}. <a href="#/scoutrep/${esc(nr)}">Scouting report</a> · <a href="#/gameplan">Game plan</a> · <a href="#/present/${esc(nr)}">Present it</a></p>${plan && String(plan.off + plan.def).trim() ? `<p class="wm">Plan started.</p>` : `<p class="wm">The game plan is still empty.</p>`}` : `<p class="wm">No next opponent set.</p>`;
    let tk = []; try { tk = (JSON.parse(localStorage.getItem("sbk_tasks") || "[]") || []).filter(x => x && !x.x && typeof x.t === "string").slice(0, 12); } catch (e) {}
    const art = `<article class="rep" aria-label="Weekly report"><header class="rhd"><div><small>${esc(H.club.name)} · WEEKLY REPORT</small><h1>Week of ${esc(new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }))}</h1><p>${esc(H.club.league || "")} ${esc(H.club.season || "")}</p></div><div class="rbrand"><b>${esc(H.club.short)}</b></div></header>
      <section><h3 class="rh n">Last game</h3>${lastH}</section><section><h3 class="rh o">Next opponent</h3>${rivalH}</section>
      <section class="rcols"><div><h3 class="rh d">Availability</h3>${lim.length ? `<ul class="rls">${lim.map(p => `<li>${esc(p.name)}: ${av[p.id].s === "o" ? "out" : "limited"}${av[p.id].n ? " (" + esc(av[p.id].n) + ")" : ""}</li>`).join("")}</ul>` : `<p>Everyone available.</p>`}</div>
      <div><h3 class="rh n">Open tasks</h3>${tk.length ? `<ul class="rls">${tk.map(x => `<li>${esc(x.t)}${x.w ? " · " + esc(String(x.w)) : ""}${x.d ? " · " + esc(String(x.d)) : ""}</li>`).join("")}</ul>` : `<p>No open tasks.</p>`}</div></section></article>`;
    return head("dashboard", "Weekly report", `<a class="btn" href="#/dashboard">‹ Dashboard</a><a class="btn" data-act="print" tabindex="0" role="button">Print or save PDF</a>`) + art; };

  // ---------- similar teams: nearest in style
  const SK = ["ortg", "drtg", "pace", "efg", "tov", "orb", "ftr", "tpar"];
  const similar = code => { const L = RL.league(), codes = Object.keys(RX.teams).filter(c => L[c]); if (!CODE.test(code || "") || !L[code]) return head("pre", "Similar teams", `<a class="btn" href="#/pre">‹ Pre Game</a>`) + card("Teams", `<p class="wm">Pick a team first.</p>` + `<ul>${codes.sort().map(c => `<li><a href="#/similar/${c}">${esc(nmT(c))}</a></li>`).join("")}</ul>`, "");
    const st = SK.map(k => { const v = codes.map(c => +L[c][k] || 0), m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length) || 1; return [m, sd]; });
    const dist = c => Math.sqrt(SK.reduce((s, k, i) => s + Math.pow(((+L[c][k] || 0) - (+L[code][k] || 0)) / st[i][1], 2), 0));
    const R = codes.filter(c => c !== code).map(c => ({ c, d: dist(c) })).sort((a, b) => a.d - b.d).slice(0, 5), mx = Math.max(...codes.filter(c => c !== code).map(dist), 1);
    const tbl = `<table class="dense"><tr><th>Team</th><th class="n">Match</th>${SK.map(k => `<th class="n">${k.toUpperCase()}</th>`).join("")}</tr><tr><td><b>${esc(nmT(code))}</b></td><td class="n">·</td>${SK.map(k => `<td class="n">${f1(L[code][k])}</td>`).join("")}</tr>${R.map(r => `<tr><td><a class="lnk" href="#/team/${r.c}">${esc(nmT(r.c))}</a> <a href="#/teamcmp/${esc(code)}/${r.c}">compare</a></td><td class="n"><b>${Math.round((1 - r.d / mx) * 100)}%</b></td>${SK.map(k => `<td class="n">${f1(L[r.c][k])}</td>`).join("")}</tr>`).join("")}</table>`;
    return head("pre", "Similar teams · " + nmT(code), `<a class="btn" href="#/team/${esc(code)}">‹ ${esc(nmT(code))}</a>`) + card("Closest in style", tbl + `<p class="wm">Distance over ${SK.length} measures (offense, defense, pace, shooting, turnovers, rebounding, free throws, threes), each scaled to the league spread. Use it to find a practice partner or a past opponent that plays like your next one.</p>`, "scrape"); };

  // ---------- presentation mode: the game plan, one slide at a time
  const PS = { i: 0 };
  const slides = code => { const p = V.gpPlan ? V.gpPlan(code) : {}, G = RL.league()[code], s = [["vs " + nmT(code), `${esc(H.club.name)} game plan`]];
    if (G) s.push(["Who they are", `ORTG ${f1(G.ortg)} · DRTG ${f1(G.drtg)} · Pace ${f1(G.pace)} · eFG ${f1(G.efg)}%`]);
    const kk = p.g && typeof p.g === "object" ? Object.entries(p.g).filter(([, v]) => String(v).trim()).slice(0, 6).map(([k, v]) => esc(k) + ": " + esc(String(v))).join("\n") : ""; if (kk) s.push(["Keys", kk]);
    [["Offense", p.off], ["Defense", p.def], ["After timeout", p.ato], ["Notes", p.notes]].forEach(([n, v]) => { if (String(v || "").trim()) s.push([n, esc(String(v).slice(0, 1500))]); });
    if (s.length < 3) s.push(["Nothing written yet", "Open Game Plan and press Draft from data."]); return s; };
  const present = code => { if (!CODE.test(code || "") || !RX.teams[code]) code = V.nextRival && V.nextRival(); if (!code || !RX.teams[code]) return head("gameplan", "Presentation", `<a class="btn" href="#/gameplan">‹ Game Plan</a>`) + card("Presentation", `<p class="wm">Pick an opponent in Game Plan first.</p>`, "");
    const S = slides(code); PS.i = Math.max(0, Math.min(PS.i, S.length - 1)); const [t, b] = S[PS.i];
    return head("gameplan", "Presentation", `<a class="btn" href="#/gameplan">‹ Game Plan</a><a class="btn" data-act="prfull" tabindex="0" role="button">Full screen</a>`) + `<div class="prs" id="prs" data-code="${esc(code)}" data-n="${S.length}"><small>${PS.i + 1} / ${S.length}</small><h2>${esc(t)}</h2><div class="prb">${b}</div><div class="prn"><button data-act="prprev" aria-label="Previous slide">‹ Back</button><button class="p" data-act="prnext" aria-label="Next slide">Next ›</button></div></div>`; };
  H.acts.prnext = () => { PS.i++; return "render"; };
  H.acts.prprev = () => { PS.i = Math.max(0, PS.i - 1); return "render"; };
  H.acts.prfull = () => { const e = document.getElementById("prs"); try { if (e && e.requestFullscreen) e.requestFullscreen(); } catch (x) {} return false; };
  document.addEventListener("keydown", e => { if (!/^#\/present/.test(location.hash) || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName)) return; if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); H.acts.prnext(); K.render(); } else if (e.key === "ArrowLeft") { e.preventDefault(); H.acts.prprev(); K.render(); } });

  // ---------- power ranking (SRS: average margin plus the average rating of opponents)
  let SRSC = null;
  const srs = () => { if (SRSC) return SRSC; const G = RX.games.filter(g => g.sa != null && g.sb != null), T = {}; G.forEach(g => { [[g.a, g.b, g.sa - g.sb], [g.b, g.a, g.sb - g.sa]].forEach(([x, y, d]) => { const o = T[x] = T[x] || { m: 0, n: 0, w: 0, opp: [] }; o.m += d; o.n++; if (d > 0) o.w++; o.opp.push(y); }); });
    const R = {}; Object.keys(T).forEach(c => { R[c] = 0; }); for (let k = 0; k < 300; k++) { const N = {}; Object.keys(T).forEach(c => { const o = T[c]; N[c] = o.m / o.n + o.opp.reduce((s, y) => s + (R[y] || 0), 0) / o.n; }); const mean = Object.keys(N).reduce((s, c) => s + N[c], 0) / Object.keys(N).length; Object.keys(N).forEach(c => { R[c] = N[c] - mean; }); }
    SRSC = Object.keys(T).map(c => ({ c, r: R[c], g: T[c].n, w: T[c].w, mg: T[c].m / T[c].n, sos: T[c].opp.reduce((s, y) => s + (R[y] || 0), 0) / T[c].n })).sort((a, b) => b.r - a.r); return SRSC; };
  const power = () => { const S = srs(), L = RL.league(), rows = S.map((x, i) => `<tr class="click" data-href="#/team/${x.c}"><td class="n">${i + 1}</td><td><a class="lnk" href="#/team/${x.c}"><b>${esc(nmT(x.c))}</b></a></td><td class="n"><b>${x.r > 0 ? "+" : ""}${f1(x.r)}</b></td><td class="n">${x.w}-${x.g - x.w}</td><td class="n">${x.mg > 0 ? "+" : ""}${f1(x.mg)}</td><td class="n">${x.sos > 0 ? "+" : ""}${f1(x.sos)}</td><td class="n">${L[x.c] ? f1(L[x.c].ortg) : "·"}</td><td class="n">${L[x.c] ? f1(L[x.c].drtg) : "·"}</td></tr>`).join("");
    return head("league", "Power ranking", `<a class="btn" href="#/league">‹ League</a>`) + card("Teams by strength", `<div class="tscroll"><table class="dense"><tr><th class="n">#</th><th>Team</th><th class="n">RATING</th><th class="n">W-L</th><th class="n">MARGIN</th><th class="n">SCHEDULE</th><th class="n">ORTG</th><th class="n">DRTG</th></tr>${rows}</table></div><p class="wm">Rating is the average point margin plus the average rating of the opponents faced, so a win against a strong team counts more. Schedule is the average rating of opponents: positive means a harder calendar. With few games per team, read it as a first guide.</p>`, "scrape"); };

  // ---------- home and away splits, close games (used on the team page)
  const splits = code => { const G = RL.teamGames(code); if (G.length < 2) return ""; const agg = a => { const p = a.reduce((s, g) => s + g.pts, 0), o = a.reduce((s, g) => s + g.opts, 0), ps = a.reduce((s, g) => s + g.poss, 0) || 1, ops = a.reduce((s, g) => s + g.oposs, 0) || 1, w = a.filter(g => g.pts > g.opts).length; return { n: a.length, w, pts: p / (a.length || 1), opts: o / (a.length || 1), ortg: p / ps * 100, drtg: o / ops * 100 }; };
    const H1 = agg(G.filter(g => g.home)), A1 = agg(G.filter(g => !g.home)), cl = G.filter(g => Math.abs(g.pts - g.opts) <= 5), cw = cl.filter(g => g.pts > g.opts).length, rw = (x) => x.n ? `<tr><td><b>${x.l}</b></td><td class="n">${x.w}-${x.n - x.w}</td><td class="n">${f1(x.pts)}</td><td class="n">${f1(x.opts)}</td><td class="n">${f1(x.ortg)}</td><td class="n">${f1(x.drtg)}</td></tr>` : "";
    return `<div class="panel" style="margin-top:12px"><h3>HOME, AWAY AND CLOSE GAMES</h3><table class="dense"><tr><th></th><th class="n">W-L</th><th class="n">PTS</th><th class="n">OPP</th><th class="n">ORTG</th><th class="n">DRTG</th></tr>${rw(Object.assign(H1, { l: "Home" }))}${rw(Object.assign(A1, { l: "Away" }))}</table><p class="wm">Close games (5 points or less): ${cw}-${cl.length - cw} from ${cl.length}. Only ${G.length} games so far, so treat it as a first read.</p></div>`; };
  V.splits = splits;
  return { weekly, similar, present, power };
});
