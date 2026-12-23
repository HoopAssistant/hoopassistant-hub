/* Client data: anonymized Nacsport exports (post game, pre game, training). Parsed in the browser, so a CSV loaded from a file or synced
   from a published Google Sheet goes through exactly the same code as the built in sessions. */
window.HUB.V2s.push(function (K) {
  const { esc, H, card, kpi, head, hbars, ls } = K;
  const SRC = "sbk_client_src", SYNC = "sbk_client_sync", EXTRA = "sbk_client_extra", VID = "sbk_client_video";
  let PT = false; const MAXROWS = 5000, MAXCSV = 2000000, SYNC_MS = 5 * 60 * 1000;
  const TYPES = { post: "Post game", pre: "Pre game", training: "Training" };
  const obj = x => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  const arr = x => (Array.isArray(x) ? x : []);
  const S = { filter: {}, lim: {}, busy: {}, msg: {}, fail: {} };

  // ---------- CSV parsing: BOM, CRLF / CR / LF, quotes, comma / semicolon / tab
  const parseCsv = text => {
    let t = String(text || "").replace(/^﻿/, ""); if (t.length > MAXCSV) t = t.slice(0, MAXCSV);
    const first = t.split(/\r\n|\r|\n/, 1)[0] || "", sep = [",", ";", "\t"].map(c => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"' && cur === "") q = true;
      else if (c === sep) { row.push(cur); cur = ""; }
      else if (c === "\r" || c === "\n") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.some(x => x !== "")) rows.push(row); row = []; if (rows.length > MAXROWS + 1) { PT = true; break; } }
      else cur += c;
    }
    if (cur !== "" || row.length) { row.push(cur); if (row.some(x => x !== "")) rows.push(row); }
    return rows;
  };
  // Nacsport and Instat style XML (instance: start, end, code, label/text) is turned into the same rows as the CSV
  const XMLHEAD = ["Inicio", "Fin", "Categoría", "Descriptores"];
  const xmlRows = text => {
    if (/<!ENTITY|<!DOCTYPE[^>]*\[/i.test(text) || typeof DOMParser !== "function") return [];
    let doc; try { doc = new DOMParser().parseFromString(text, "application/xml"); } catch (e) { return []; }
    if (!doc || doc.getElementsByTagName("parsererror").length) return [];
    const out = [XMLHEAD], ins = doc.getElementsByTagName("instance");
    if (ins.length > MAXROWS + 1) PT = true;
    for (let i = 0; i < ins.length && out.length <= MAXROWS; i++) {
      const el = ins[i], one = n => { const x = el.getElementsByTagName(n)[0]; return x ? (x.textContent || "").trim() : ""; };
      const a = parseFloat(one("start")), b = parseFloat(one("end")); if (!isFinite(a) || !isFinite(b) || b < a || a < 0) continue;
      const labs = Array.prototype.map.call(el.getElementsByTagName("label"), l => { const t = l.getElementsByTagName("text")[0]; return t ? (t.textContent || "").trim().replace(/\s+-\s+/g, " ") : ""; }).filter(Boolean);
      out.push([mmss(Math.floor(a)), mmss(Math.ceil(b)), one("code") || "(none)", labs.join(" - ")]);
    }
    return out;
  };
  const isXml = t => /^\s*(?:\uFEFF)?<(?:\?xml|file\b|ALL_INSTANCES|instance\b)/i.test(String(t || "").slice(0, 400));
  const parseAny = t => isXml(t) ? xmlRows(String(t)) : parseCsv(t);
  const toCsv = rows => rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(",")).join("\n");
  const fold = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const secs = s => { const m = /^(?:(\d{1,3}):)?(\d{1,3}):(\d{2})(?:\.\d+)?$/.exec(String(s || "").trim()); if (!m) return null; return (m[1] ? +m[1] * 3600 : 0) + (+m[2]) * 60 + +m[3]; };
  const mmss = n => { n = Math.max(0, Math.round(n || 0)); const h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), s = n % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0"); };
  const clean = s => String(s || "").replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
  const strip = s => clean(s).replace(/^#[A-Z0-9]+\s+/, "");

  // rows -> clips. A clip: [start, end, category, quarter, zone, [players], [other tags]]
  const normalize = rows => {
    rows = arr(rows); if (!rows.length) return { clips: [], bad: 0, ok: false };
    const hd = rows[0].map(fold), find = (names, d) => { const i = hd.findIndex(h => names.indexOf(h) >= 0); return i >= 0 ? i : d; };
    const iS = find(["inicio", "start", "begin"], 0), iE = find(["fin", "end"], 1), iC = find(["categoria", "category"], 2), iD = find(["descriptores", "descriptors", "descripcion"], 3);
    const known = hd.some(h => ["inicio", "start", "categoria", "category"].indexOf(h) >= 0), body = known || secs(rows[0][iS]) == null ? rows.slice(1) : rows;
    const clips = []; let bad = 0, trunc = false;
    for (const r of body) {
      const a = secs(r[iS]), b = secs(r[iE]); if (a == null || b == null || b < a) { bad++; continue; }
      let qt = "", zone = "", pl = [], tags = [];
      for (const raw of String(r[iD] || "").split(/\s+-\s+/)) {
        const t = strip(raw); if (!t) continue;
        let m;
        if ((m = /^(?:J\d+\s+)?((?:Own|Opp)\s+\w+)$/.exec(clean(raw).replace(/^#/, ""))) || (m = /^((?:Own|Opp)\s+\w+)$/.exec(t))) { pl.indexOf(m[1]) < 0 && pl.push(m[1]); }
        else if (/^(\d)Q$|^OT\d?$/.test(t)) qt = t;
        else if (/^[CM][1-3]$/.test(t)) zone = zone || t;
        else if (tags.indexOf(t) < 0) tags.push(t);
      }
      clips.push([a, b, strip(r[iC]) || "(none)", qt, zone, pl, tags]);
      if (clips.length >= MAXROWS) { trunc = body.length > clips.length + bad; break; }
    }
    return { clips, bad, trunc, ok: clips.length > 0 };
  };

  // ---------- video: a link per session, clips play at their minute (YouTube plays inside the page, other links open in a new tab)
  const okVideo = v => { try { const u = new URL(String(v).trim()); return u.protocol === "https:" ? u.href.slice(0, 600) : ""; } catch (e) { return ""; } };
  const ytId = v => { try { const u = new URL(v), h = u.hostname.replace(/^(www|m)\./, ""); let id = "";
    if (h === "youtu.be") id = u.pathname.slice(1); else if (h === "youtube.com" || h === "youtube-nocookie.com") { if (u.pathname === "/watch") id = u.searchParams.get("v") || ""; else { const m = /^\/(?:embed|shorts|live)\/([\w-]{6,20})/.exec(u.pathname); id = m ? m[1] : ""; } }
    return /^[\w-]{6,20}$/.test(id) ? id : ""; } catch (e) { return ""; } };
  const vget = id => { const v = obj(obj(ls.get(VID))[id]); return { url: okVideo(v.url || ""), off: Math.max(-3600, Math.min(3600, +v.off || 0)) }; };
  const vset = (id, patch) => { const all = obj(ls.get(VID)), cur = Object.assign({}, obj(all[id]), patch); if (!cur.url && !cur.off) delete all[id]; else all[id] = cur; ls.set(VID, all); };
  const PRE = 3;
  const embed = (v, s0, e0) => { const id = ytId(v.url); if (!id) return ""; const a = Math.max(0, Math.floor(s0 + v.off - PRE)), b = Math.ceil(e0 + v.off + 1);
    return `https://www.youtube-nocookie.com/embed/${id}?start=${a}&end=${b}&autoplay=1&rel=0&modestbranding=1&playsinline=1`; };
  const PL = {};   // session id -> clip being played [start, end]
  // ---------- sessions: built in + files loaded by the user; the newest synced copy wins
  const builtin = () => arr(obj(H.client).sessions);
  const extras = () => arr(ls.get(EXTRA)).filter(x => x && typeof x.id === "string" && typeof x.csv === "string");
  const syncs = () => obj(ls.get(SYNC)), urls = () => obj(ls.get(SRC));
  const sessions = () => builtin().concat(extras().map(x => Object.assign({}, x, { extra: true })));
  const CACHE = {};
  const data = s => { const sy = obj(syncs()[s.id]), csv = typeof sy.csv === "string" ? sy.csv : s.csv, key = s.id + ":" + csv.length + ":" + (sy.ts || 0), c = CACHE[s.id]; if (c && c.key === key) return c.v; const v = Object.assign(normalize(parseAny(csv)), { synced: sy.ts || 0 }); CACHE[s.id] = { key, v }; return v; };

  // ---------- statistics
  const count = (list, f) => { const m = {}; for (const x of list) for (const k of f(x)) m[k] = (m[k] || 0) + 1; return Object.keys(m).map(k => [k, m[k]]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); };
  const bars = (rows, n, col) => rows.length ? hbars(rows.slice(0, n).map(([k, v]) => ({ k: esc(k), v, c: col })), {}) : '<p class="note">No data.</p>';
  // defensive actions (everything else is offense)
  const DEFSET = ["pnr side defense", "middle pnr (1) defense", "middle pnr (2) defense", "step up defense", "pnr empty defense", "baseline pnr defense", "pnr 4 defense", "drag pnr defense", "far pnr defense", "pnr guards defense", "last seconds defense", "balance", "1n1 - without ball", "ho", "pass & chase", "off screen", "duck in", "post up", "press", "regular press", "zone", "other def", "defensive rebound", "back pick", "helps"];
  const isDef = c => { const k = fold(c); return DEFSET.indexOf(k) >= 0 || /\bdefens|\bdef\b/.test(k); };
  const DIMS = [["cat", "Category"], ["q", "Quarter"], ["zone", "Zone"], ["tag", "Tag"], ["pl", "Player"]], DK = DIMS.map(x => x[0]);
  const vals = (c, d) => d === "cat" ? [c[2]] : d === "q" ? (c[3] ? [c[3]] : []) : d === "zone" ? (c[4] ? [c[4]] : []) : d === "tag" ? c[6] : c[5];
  const isSel = (f, d, k) => d === "pl" ? f.pl.indexOf(k) >= 0 : f[d] === k;
  const anySel = (f, d) => d === "pl" ? f.pl.length > 0 : !!f[d];
  const filt = (clips, f, skip) => { skip = skip || []; const sk = d => skip.indexOf(d) >= 0;
    return clips.filter(c => (sk("side") || !f.side || isDef(c[2]) === (f.side === "def")) && (sk("q") || !f.q || c[3] === f.q) && (sk("cat") || !f.cat || c[2] === f.cat) && (sk("zone") || !f.zone || c[4] === f.zone) && (sk("tag") || !f.tag || c[6].indexOf(f.tag) >= 0) && (sk("pl") || f.pl.every(p => c[5].indexOf(p) >= 0))); };
  const FK = id => S.filter[id] || (S.filter[id] = { pl: [], cat: "", q: "", zone: "", tag: "", side: "", dim: "cat", ord: "desc", min: 1 });
  const pc = (v, t) => t ? Math.round(v * 100 / t) + "%" : "0%";

  // ---------- views
  const status = id => S.msg[id] ? `<p class="note" role="status">${esc(S.msg[id])}</p>` : "";
  const sourcesCard = () => {
    const u = urls(), sy = syncs();
    const rows = sessions().map(s => { const d = data(s), t = obj(sy[s.id]).ts; return `<tr><td><b>${esc(s.label)}</b><br><small class="mut">${esc(TYPES[s.type] || s.type)} · ${d.clips.length} clips${d.bad ? ` · ${d.bad} rows skipped` : ""}${t ? " · synced " + esc(new Date(t).toLocaleString()) : " · built in copy"}</small></td>
      <td><input class="clurl" type="url" inputmode="url" maxlength="600" placeholder="Published Google Sheet CSV link" aria-label="Google Sheet CSV link for ${esc(s.label)}" data-inp="clurl" data-id="${esc(s.id)}" value="${esc(u[s.id] || "")}"></td>
      <td><input class="clurl" type="url" inputmode="url" maxlength="600" placeholder="Video link (YouTube plays here)" aria-label="Video link for ${esc(s.label)}" data-chg="clvid" data-id="${esc(s.id)}" value="${esc(vget(s.id).url)}"> <label class="note">offset s <input type="number" step="1" min="-3600" max="3600" style="width:64px" aria-label="Video offset in seconds for ${esc(s.label)}" data-chg="clvoff" data-id="${esc(s.id)}" value="${vget(s.id).off}"></label></td>
      <td><button class="mbtn" data-act="clsync" data-id="${esc(s.id)}" ${S.busy[s.id] ? "disabled" : ""}>${S.busy[s.id] ? "Syncing..." : "Sync"}</button>${s.extra ? ` <button class="mbtn" data-act="cldel" data-id="${esc(s.id)}">Remove</button>` : ""}</td></tr>${S.msg[s.id] ? `<tr><td colspan="4">${status(s.id)}</td></tr>` : ""}`; }).join("");
    return card("Data sources", `<p class="note">Each session can read a Google Sheet tab published as CSV (File, Share, Publish to web, pick the tab, format CSV). The link is read when you open this page and at most every 5 minutes. Upload only anonymized files: a published link is readable by anyone who has it. A video link lets every clip play at its minute. Use the offset when the video starts at a different time than the tagging (seconds, positive if the video is later).</p>
      <table class="dense clsrc"><tr><th>Session</th><th>Google Sheet link</th><th>Video link</th><th></th></tr>${rows}</table>
      <div class="ctrlrow" style="margin-top:12px"><button class="mbtn p" data-act="clsyncall">Sync all</button>
      <label class="gpl"><b>Load a CSV from this computer</b><span class="note"> (Nacsport or Instat export, XML or CSV. CSV columns: Inicio, Fin, Categoría, Descriptores)</span><br>
      <select data-chg="cltype" aria-label="Type of session to load"><option value="post">Post game</option><option value="pre">Pre game</option><option value="training">Training</option></select>
      <input type="file" accept=".csv,.xml,.xlsx,text/csv,text/xml,application/xml,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" data-chg="clfile" aria-label="Choose a CSV, XML or Excel file"></label></div>${status("_file")}`, "client");
  };
  const aggregate = list => { const all = [].concat(...list.map(s => data(s).clips)); return all; };
  const index = () => {
    const ss = sessions(), pre = ss.filter(s => s.type === "pre"), tr = ss.filter(s => s.type === "training"), post = ss.filter(s => s.type === "post");
    const link = s => `<a class="lnk" href="#/client/${esc(s.id)}"><b>${esc(s.label)}</b></a>`;
    const tbl = l => `<table class="dense"><tr><th>Session</th><th>Team</th><th class="n">Clips</th><th class="n">Clip time</th><th class="n">Avg clip</th></tr>${l.map(s => { const d = data(s), tot = d.clips.reduce((a, c) => a + (c[1] - c[0]), 0); return `<tr><td>${link(s)}</td><td>${esc(s.team || "")}</td><td class="n">${d.clips.length}</td><td class="n">${mmss(tot)}</td><td class="n">${d.clips.length ? Math.round(tot / d.clips.length) + " s" : ""}</td></tr>`; }).join("")}</table>`;
    const grp = (title, l, empty) => card(title, l.length ? tbl(l) + (l[0].type === "pre" ? `<p style="margin:12px 0 0"><a class="btn" href="#/client/report/pre">Rival report, one page PDF</a></p>` : "") : `<p class="note">${empty}</p>`, "client", "", String(l.length));
    const list = grp("Our team: post game", post, "Load a post game CSV below.") + grp("Rival: pre game", pre, "Load a pre game CSV below.") + grp("Training", tr, "Load a training CSV below.");
    let scout = "";
    if (pre.length) { const all = aggregate(pre), n = pre.length;
      scout = card(`Scouting summary, ${esc(pre[0].team || "rival")}, ${n} game${n > 1 ? "s" : ""}`, `<div class="grid g2"><div><h3>Offense: most used sets and actions</h3>${bars(count(all.filter(c => !isDef(c[2])), c => [c[2]]), 12, "#2f5bd0")}</div><div><h3>Defense: what they face and how</h3>${bars(count(all.filter(c => isDef(c[2])), c => [c[2]]), 12, "#b5373a")}</div></div><div class="grid g2" style="margin-top:12px"><div><h3>Players involved</h3>${bars(count(all, c => c[5]), 10, "#8a6b00")}</div><div><h3>By quarter</h3>${bars(count(all, c => c[3] ? [c[3]] : []), 6, "#1a7d52")}</div></div><div class="grid g2" style="margin-top:12px"><div><h3>By zone</h3>${bars(count(all, c => c[4] ? [c[4]] : []), 6, "#8a6b00")}</div><div></div></div>`, "client"); }
    let games = "";
    if (pre.length > 1) { const allc = count(aggregate(pre), c => [c[2]]), offc = allc.filter(x => !isDef(x[0])).slice(0, 8), defc = allc.filter(x => isDef(x[0])).slice(0, 8), per = pre.map(s => Object.fromEntries(count(data(s).clips, c => [c[2]]))), mx2 = Math.max(1, ...per.map(m => Math.max(0, ...Object.values(m))));
      games = card("Game by game", `<div class="tw"><table class="dense hm"><tr><th>Category</th>${pre.map(s => `<th class="n"><a class="lnk" href="#/client/${esc(s.id)}">${esc(s.label.length > 16 ? s.label.slice(0, 15) + "…" : s.label)}</a></th>`).join("")}<th class="n">Total</th></tr>${[["Offense", offc], ["Defense", defc]].map(([t, l]) => l.length ? `<tr><th colspan="${pre.length + 2}" class="cgh ${t === "Defense" ? "d" : "o"}">${t}</th></tr>` + l.map(([k, t]) => `<tr><th>${esc(k)}</th>${per.map(m => { const v = m[k] || 0; return `<td><span class="hc" style="background:rgba(47,91,208,${v ? (.1 + .75 * v / mx2).toFixed(2) : 0});color:${v / mx2 > .55 ? "#fff" : "inherit"}">${v || ""}</span></td>`; }).join("")}<td class="n"><b>${t}</b></td></tr>`).join("") : "").join("")}</table></div><p class="note">Shows what the rival repeats from game to game. A dark row across all games is a habit, a single dark cell is a one off.</p>`, "client"); }
    let cmp = "";
    if (tr.length > 1) { const cats = count(aggregate(tr), c => [c[2]]).map(x => x[0]).slice(0, 10), cs = tr.map(s => Object.fromEntries(count(data(s).clips, c => [c[2]])));
      cmp = card("Training comparison", `<table class="dense"><tr><th>Category</th>${tr.map(s => `<th class="n">${esc(s.label.replace("Training ", ""))}</th>`).join("")}</tr>${cats.map(k => `<tr><td>${esc(k)}</td>${cs.map(m => `<td class="n">${m[k] || 0}</td>`).join("")}</tr>`).join("")}</table>`, "client"); }
    return head("client", "Client Data", '<span class="note">Anonymized test data from a real client</span>') + `<div class="wm">For privacy reasons, player, team and set names are replaced by codes. Real tagging exports (Nacsport): Own = your team, Opp = the scouted rival, Rival 1 and 2, Opponent A to C.</div>` + list + scout + games + cmp + sourcesCard();
  };
  const player = (id, fl, vd) => {
    const pl = PL[id]; if (!pl || !ytId(vd.url)) return ""; const i = fl.findIndex(c => c[0] === pl[0] && c[1] === pl[1]), c = fl[i] || [pl[0], pl[1], "", "", "", [], []], src = embed(vd, pl[0], pl[1]);
    return `<aside class="vplay" aria-label="Clip player"><div class="vph"><b>${esc(c[2] || "Clip")}</b><span>${mmss(pl[0])}${i >= 0 ? " · " + (i + 1) + " of " + fl.length : ""}</span><button type="button" class="mbtn" data-act="clstep" data-id="${esc(id)}" data-d="-1" ${i <= 0 ? "disabled" : ""} aria-label="Previous clip">&lsaquo;</button><button type="button" class="mbtn" data-act="clstep" data-id="${esc(id)}" data-d="1" ${i < 0 || i >= fl.length - 1 ? "disabled" : ""} aria-label="Next clip">&rsaquo;</button><button type="button" class="mbtn" data-act="clstop" data-id="${esc(id)}" aria-label="Close player">&times;</button></div><iframe src="${esc(src)}" title="Clip video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></aside>`;
  };
  const detail = id => {
    const s = sessions().find(x => x.id === id); if (!s) return `<div class="sb"><h2>Not found</h2><p>That session does not exist. <a class="lnk" href="#/client">Back to Client Data</a></p></div>`;
    const d = data(s), f = FK(id), all = d.clips, fl = filt(all, f), tot = fl.reduce((a, c) => a + (c[1] - c[0]), 0), on = new Set(fl);
    const players = count(all, c => c[5]).map(x => x[0]), cats = count(all, c => [c[2]]), qs = count(all, c => c[3] ? [c[3]] : []);
    const nf = (f.side ? 1 : 0) + (f.pl.length ? 1 : 0) + (f.cat ? 1 : 0) + (f.q ? 1 : 0) + (f.zone ? 1 : 0) + (f.tag ? 1 : 0);
    const same = sessions().filter(x => x.type === s.type);
    const pick = same.length > 1 ? `<div class="cpick">${same.map(x => `<a class="${x.id === id ? "on" : ""}" href="#/client/${esc(x.id)}">${esc(x.label)}</a>`).join("")}</div>` : "";
    // takeaways on what is currently selected
    const tc = count(fl, c => [c[2]])[0], tp = count(fl, c => c[5])[0], tq = count(fl, c => c[3] ? [c[3]] : [])[0], tz = count(fl, c => c[4] ? [c[4]] : [])[0];
    const tk = (h, k, v, sub) => `<div class="tk"><small>${h}</small><b>${esc(k || "none")}</b><span>${v}</span>${sub ? `<em>${sub}</em>` : ""}</div>`;
    const take = `<div class="tks">${tk("Most used", tc && tc[0], tc ? tc[1] + " clips · " + pc(tc[1], fl.length) : "", "")}${tk("Most involved player", tp && tp[0], tp ? tp[1] + " clips · " + pc(tp[1], fl.length) : "", "")}${tk("Busiest quarter", tq && tq[0], tq ? tq[1] + " clips · " + pc(tq[1], fl.length) : "", "")}${tk("Busiest zone", tz && tz[0], tz ? tz[1] + " clips · " + pc(tz[1], fl.length) : "", "")}</div>`;
    // the interactive panel: pick what to look at, click a bar to filter everything else
    const dim = DK.indexOf(f.dim) >= 0 ? f.dim : "cat", base = filt(all, f, [dim]);
    let cn = count(base, c => vals(c, dim)).filter(x => x[1] >= (f.min || 1)); if (f.ord === "asc") cn = cn.slice().reverse();
    const mx = Math.max(1, ...cn.map(x => x[1])), shown = cn.slice(0, 40), as = anySel(f, dim);
    const brow = ([k, v]) => { const sl = isSel(f, dim, k); return `<button type="button" class="cb ${sl ? "sel" : ""} ${as && !sl ? "dim" : ""}" data-act="clbar" data-id="${esc(id)}" data-d="${dim}" data-k="${esc(k)}" aria-pressed="${sl}"><span class="n">${esc(k)}</span><span class="tr"><i style="width:${(v * 100 / mx).toFixed(1)}%"></i></span><b>${v}</b><small>${pc(v, base.length)}</small></button>`; };
    const gh = (t, l) => `<h4 class="cgh ${t === "Defense" ? "d" : "o"}">${t} <small>${l.reduce((a, x) => a + x[1], 0)} clips</small></h4>`;
    let barRows;
    if (dim === "cat") { const od = shown.filter(x => !isDef(x[0])), dd = shown.filter(x => isDef(x[0]));
      barRows = (od.length ? gh("Offense", od) + od.map(brow).join("") : "") + (dd.length ? gh("Defense", dd) + dd.map(brow).join("") : ""); }
    else barRows = shown.map(brow).join("");
    const panel = card("Explore", `<div class="ctrlrow cdim"><span class="wm">SIDE</span><div class="seg">${[["", "All"], ["off", "Offense"], ["def", "Defense"]].map(([k, n]) => `<a class="${f.side === k ? "on" : ""}" data-act="clside" data-id="${esc(id)}" data-k="${k}" role="button" aria-pressed="${f.side === k}">${n}</a>`).join("")}</div><span class="wm">VIEW BY</span><div class="seg">${DIMS.map(([k, n]) => `<a class="${k === dim ? "on" : ""}" data-act="cldim" data-id="${esc(id)}" data-d="${k}" role="button" aria-pressed="${k === dim}">${n}</a>`).join("")}</div>
        <label>Order <select data-chg="clord" data-id="${esc(id)}" aria-label="Order"><option value="desc" ${f.ord !== "asc" ? "selected" : ""}>Most to least</option><option value="asc" ${f.ord === "asc" ? "selected" : ""}>Least to most</option></select></label>
        <label>Min clips <input type="number" min="1" max="50" value="${f.min || 1}" data-chg="clmin" data-id="${esc(id)}" aria-label="Minimum clips" style="width:70px"></label>
        ${nf ? `<button class="mbtn" data-act="clreset" data-id="${esc(id)}">Clear ${nf} filter${nf > 1 ? "s" : ""}</button>` : ""}</div>
      <p class="note">Click a bar to filter everything on this page. Click it again to remove the filter. Filters combine, so you can pick a category, then a player, then a quarter.</p>
      <div class="cbars">${barRows || '<p class="note">Nothing to show with these settings.</p>'}</div>${cn.length > shown.length ? `<p class="note">Showing the top ${shown.length} of ${cn.length}.</p>` : ""}`, "client");
    // timeline of the whole session: blue clips match the filters
    const mxT = Math.max(1, ...all.map(c => c[1])), tl = card("Timeline", `<svg viewBox="0 0 1000 52" class="ctl" role="img" aria-label="Clips along the video, ${fl.length} of ${all.length} match the filters" preserveAspectRatio="none">${all.map(c => { const m = on.has(c); return `<rect x="${(c[0] * 1000 / mxT).toFixed(1)}" y="${m ? 4 : 18}" width="${Math.max(1.5, (c[1] - c[0]) * 1000 / mxT).toFixed(1)}" height="${m ? 40 : 14}" fill="${m ? "#2f5bd0" : "#cfc9b8"}"/>`; }).join("")}</svg>
      <div class="axisn"><span>0:00</span><span>${mmss(mxT / 2)}</span><span>${mmss(mxT)}</span></div><p class="note">Every tick is a clip, placed where it sits in the video. Blue clips match the current filters.</p>`, "client");
    // players by category matrix
    const hb = filt(all, f, ["cat", "pl"]), hp = count(hb, c => c[5]).slice(0, 8), hc = count(hb, c => [c[2]]).slice(0, 8).sort((a, b) => isDef(a[0]) - isDef(b[0]));
    const cell = {}; for (const c of hb) for (const p of c[5]) { cell[p + "|" + c[2]] = (cell[p + "|" + c[2]] || 0) + 1; }
    const hmx = Math.max(1, ...Object.values(cell)), one = f.pl.length === 1 ? f.pl[0] : "";
    const hm = hp.length && hc.length ? card("Players by category", `<div class="tw"><table class="dense hm"><tr><th></th>${hc.map(([k]) => `<th title="${esc(k)}">${esc(k.length > 14 ? k.slice(0, 13) + "…" : k)}</th>`).join("")}</tr>${hp.map(([p]) => `<tr><th>${esc(p)}</th>${hc.map(([k]) => { const v = cell[p + "|" + k] || 0, sl = f.cat === k && one === p; return `<td><button type="button" class="hc ${sl ? "sel" : ""}" ${v ? "" : "disabled"} data-act="clcell" data-id="${esc(id)}" data-p="${esc(p)}" data-k="${esc(k)}" style="background:rgba(47,91,208,${v ? (.1 + .75 * v / hmx).toFixed(2) : 0});color:${v / hmx > .55 ? "#fff" : "inherit"}" aria-label="${esc(p)}, ${esc(k)}: ${v} clips">${v || ""}</button></td>`; }).join("")}</tr>`).join("")}</table></div><p class="note">Darker means more clips. Click a number to filter by that player and category.</p>`, "client") : "";
    const chips = players.map(p => `<a class="fchip ${f.pl.indexOf(p) >= 0 ? "on" : ""}" data-act="clpl" data-id="${esc(id)}" data-p="${esc(p)}" role="button" aria-pressed="${f.pl.indexOf(p) >= 0}">${esc(p)}</a>`).join("");
    const lim = S.lim[id] || 60, vd = vget(id), yt = ytId(vd.url);
    const rows = fl.slice(0, lim).map(c => `<tr>${vd.url ? `<td>${yt ? `<button type="button" class="mbtn p" data-act="clplay" data-id="${esc(id)}" data-s="${c[0]}" data-e="${c[1]}" aria-label="Play clip at ${mmss(c[0])}">&#9654;</button>` : `<a class="mbtn" href="${esc(vd.url)}" target="_blank" rel="noopener noreferrer">Open</a>`}</td>` : ""}<td class="n">${mmss(c[0])}</td><td class="n">${mmss(c[1] - c[0])}</td><td><a class="lnk" data-act="clbar" data-id="${esc(id)}" data-d="cat" data-k="${esc(c[2])}">${esc(c[2])}</a></td><td>${esc(c[3])}</td><td>${esc(c[4])}</td><td>${c[5].map(esc).join(", ")}</td><td>${c[6].map(esc).join(" · ")}</td></tr>`).join("");
    return head("client", esc(s.label), `<a class="btn" href="#/client/report/${esc(s.id)}">Report (PDF)</a> <a class="btn" data-act="clcsv" data-id="${esc(s.id)}" tabindex="0" role="button">Export clips (CSV)</a> <a class="btn" href="#/client/compare/${esc(s.id)}">Compare</a> <a class="btn" href="#/client">‹ All sessions</a>`) + `<div class="wm">${esc(TYPES[s.type] || s.type)} · ${esc(s.team || "")} · anonymized test data${d.synced ? " · synced " + esc(new Date(d.synced).toLocaleString()) : ""}${d.bad ? ` · ${d.bad} rows skipped` : ""}</div>` + pick + status(id)
      + `<div class="grid g4" style="margin-bottom:14px">${kpi("Clips", fl.length + (fl.length !== all.length ? " of " + all.length : ""))}${kpi("Clip time", mmss(tot))}${kpi("Average clip", fl.length ? Math.round(tot / fl.length) + " s" : "0 s")}${kpi("Players tagged", players.length)}</div>`
      + player(id, fl, vd) + take + panel + tl + hm
      + card("Filters", `<div class="ctrlrow"><label>Category <select data-chg="clcat" data-id="${esc(id)}" aria-label="Category filter"><option value="">All</option><optgroup label="Offense">${cats.filter(x => !isDef(x[0])).map(([k, v]) => `<option value="${esc(k)}" ${f.cat === k ? "selected" : ""}>${esc(k)} (${v})</option>`).join("")}</optgroup><optgroup label="Defense">${cats.filter(x => isDef(x[0])).map(([k, v]) => `<option value="${esc(k)}" ${f.cat === k ? "selected" : ""}>${esc(k)} (${v})</option>`).join("")}</optgroup></select></label>
        <label>Quarter <select data-chg="clq" data-id="${esc(id)}" aria-label="Quarter filter"><option value="">All</option>${qs.map(([k]) => `<option value="${esc(k)}" ${f.q === k ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></label>
        ${nf ? `<button class="mbtn" data-act="clreset" data-id="${esc(id)}">Clear filters</button>` : ""}</div>
        <p class="note">Pick one or more players: only clips where all of them appear are kept (pairs and trios).</p><div class="fchips">${chips || '<span class="note">No players tagged.</span>'}</div>`, "client")
      + card("Clips", fl.length ? `<div class="tw"><table class="dense"><tr>${vd.url ? "<th>Play</th>" : ""}<th class="n">Start</th><th class="n">Length</th><th>Category</th><th>Q</th><th>Zone</th><th>Players</th><th>Tags</th></tr>${rows}</table></div>${fl.length > lim ? `<p class="note">Showing ${lim} of ${fl.length}. <a class="lnk" data-act="clmore" data-id="${esc(id)}">Show 60 more</a></p>` : ""}` : '<p class="note">No clips match these filters.</p>', "client", "", String(fl.length));
  };

  // ---------- one page rival report (A4, printed or saved as PDF from the browser)
  const report = arg => {
    const ss = sessions(), list = arg === "pre" ? ss.filter(s => s.type === "pre") : ss.filter(s => s.id === arg);
    if (!list.length) return `<div class="sb"><h2>Report not available</h2><p>There is no session for this report. <a class="lnk" href="#/client">Back to Client Data</a></p></div>`;
    const per = list.map(s => ({ s, c: data(s).clips })), all = [].concat(...per.map(x => x.c)), n = list.length;
    const off = all.filter(c => !isDef(c[2])), def = all.filter(c => isDef(c[2])), team = list[0].team || "Rival";
    const tot = all.reduce((a, c) => a + (c[1] - c[0]), 0), multi = n > 1;
    const co = count(off, c => [c[2]]), cd = count(def, c => [c[2]]), cp = count(all, c => c[5]), cq = count(all, c => c[3] ? [c[3]] : []), cz = count(all, c => c[4] ? [c[4]] : []);
    const perCat = k => per.map(x => x.c.filter(c => c[2] === k).length);
    const habits = multi ? co.filter(([k]) => perCat(k).every(v => v >= 2)).slice(0, 5).map(x => x[0]) : [];
    const pts = [];
    if (co[0]) pts.push(`Most used offensive action: <b>${esc(co[0][0])}</b>, ${co[0][1]} clips (${pc(co[0][1], off.length)} of their offense).`);
    if (co[1]) pts.push(`Next most used: <b>${esc(co[1][0])}</b> (${co[1][1]}) and ${co[2] ? `<b>${esc(co[2][0])}</b> (${co[2][1]})` : "little else"}.`);
    if (cd[0]) pts.push(`Defensive action most often tagged: <b>${esc(cd[0][0])}</b>, ${cd[0][1]} clips (${pc(cd[0][1], def.length)} of their defense).`);
    if (cp[0]) pts.push(`Most involved player: <b>${esc(cp[0][0])}</b> in ${cp[0][1]} clips${cp[1] ? `, then <b>${esc(cp[1][0])}</b> (${cp[1][1]})` : ""}.`);
    if (cq[0]) pts.push(`Busiest quarter: <b>${esc(cq[0][0])}</b> with ${cq[0][1]} clips (${pc(cq[0][1], all.length)}).`);
    if (habits.length) pts.push(`Repeated in every game: <b>${habits.map(esc).join(", ")}</b>.`);
    const mx = l => Math.max(1, ...l.map(x => x[1]));
    const tbl = (title, l, tone, total) => `<h3 class="rh ${tone}">${title}<small>${total} clips</small></h3>${l.length ? `<table class="rt"><tr><th>Action</th><th class="n">Clips</th><th class="n">Share</th><th class="bw"></th>${multi ? per.map((x, i) => `<th class="n">G${i + 1}</th>`).join("") : ""}</tr>${l.slice(0, 10).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${v}</td><td class="n">${pc(v, total)}</td><td class="bw"><span class="rbar ${tone}"><i style="width:${(v * 100 / mx(l)).toFixed(0)}%"></i></span></td>${multi ? perCat(k).map(x => `<td class="n">${x}</td>`).join("") : ""}</tr>`).join("")}</table>` : '<p class="note">No clips.</p>'}`;
    const mini = (title, l) => `<div><h3 class="rh n">${title}</h3>${l.length ? `<table class="rt">${l.slice(0, 6).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${v}</td><td class="bw"><span class="rbar n"><i style="width:${(v * 100 / mx(l)).toFixed(0)}%"></i></span></td></tr>`).join("")}</table>` : '<p class="note">None.</p>'}</div>`;
    const games = multi ? `<h3 class="rh n">Games analysed</h3><table class="rt"><tr><th>#</th><th>Session</th><th class="n">Clips</th><th class="n">Offense</th><th class="n">Defense</th></tr>${per.map((x, i) => `<tr><td>G${i + 1}</td><td>${esc(x.s.label)}</td><td class="n">${x.c.length}</td><td class="n">${x.c.filter(c => !isDef(c[2])).length}</td><td class="n">${x.c.filter(c => isDef(c[2])).length}</td></tr>`).join("")}</table>` : "";
    const d = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    return `<div class="rtool"><a class="btn" href="#/client">‹ Client Data</a><button class="mbtn p" data-act="clprint">Print or save as PDF</button><span class="note">In the print window choose "Save as PDF". Turn off headers and footers for the cleanest page.</span></div>
    <article class="rep" aria-label="Rival scouting report">
      <header class="rhd"><div><small>${esc(H.club.name)} · SCOUTING REPORT</small><h1>${esc(team)}</h1><p>${n} game${multi ? "s" : ""} analysed · ${all.length} clips · ${mmss(tot)} of video · ${esc(d)}</p></div><div class="rbrand"><b>${esc(H.club.short)}</b></div></header>
      <section><h3 class="rh n">Key takeaways</h3><ul class="rul">${pts.map(x => `<li>${x}</li>`).join("") || "<li>Not enough tagged clips for takeaways.</li>"}</ul></section>
      <section class="rcols">${tbl("Offense", co, "o", off.length)}${tbl("Defense", cd, "d", def.length)}</section>
      <section class="rcols3">${mini("Players involved", cp)}${mini("By quarter", cq)}${mini("By zone", cz)}</section>
      <section>${games}</section>
      <footer class="rft"><span>${esc(H.brand ? H.brand.footer : "HoopAssistant")} · Scouting and video analytics</span><span>For privacy reasons, player, team and set names are replaced by codes.</span></footer>
    </article>`;
  };

  // ---------- compare two sessions
  const CMP = {};
  const compare = a => {
    const ss = sessions(), A = ss.find(x => x.id === a); if (!A) return `<div class="sb"><h2>Not found</h2><p>That session does not exist. <a class="lnk" href="#/client">Back to Client Data</a></p></div>`;
    const others = ss.filter(x => x.id !== A.id); if (!others.length) return head("client", "Compare sessions", '<a class="btn" href="#/client">‹ All sessions</a>') + `<div class="sb"><p>Add a second session to compare.</p></div>`;
    const B = others.find(x => x.id === CMP[A.id]) || others.find(x => x.type === A.type) || others[0];
    const da = data(A).clips, db = data(B).clips, tot = l => l.reduce((x, c) => x + (c[1] - c[0]), 0), n1 = da.length || 1, n2 = db.length || 1;
    const ca = Object.fromEntries(count(da, c => [c[2]])), cb = Object.fromEntries(count(db, c => [c[2]])), keys = Object.keys(Object.assign({}, ca, cb));
    const row = k => { const x = ca[k] || 0, y = cb[k] || 0, pa = x / n1 * 100, pb = y / n2 * 100, d = pb - pa; return { k, x, y, pa, pb, d }; };
    const rows = keys.map(row).sort((p, q) => Math.abs(q.d) - Math.abs(p.d) || q.x + q.y - p.x - p.y);
    const tbl = (l, t) => l.length ? `<h3 class="sh">${t}</h3><div class="tscroll"><table class="dense"><tr><th>Category</th><th class="n">${esc(A.label)}</th><th class="n">% of A</th><th class="n">${esc(B.label)}</th><th class="n">% of B</th><th class="n">Change (points)</th></tr>${l.slice(0, 25).map(r => `<tr><td>${esc(r.k)}</td><td class="n">${r.x}</td><td class="n">${r.pa.toFixed(1)}%</td><td class="n">${r.y}</td><td class="n">${r.pb.toFixed(1)}%</td><td class="n"><b class="${Math.abs(r.d) < 1 ? "" : r.d > 0 ? "w" : "l"}">${r.d > 0 ? "+" : ""}${r.d.toFixed(1)}</b></td></tr>`).join("")}</table></div>` : "";
    const side = l => l.filter(c => isDef(c[2])).length;
    const kp = (t, x, y) => `<div class="panel"><h3>${t}</h3><div class="grid g2"><div class="kpi"><small>A</small><b>${x}</b></div><div class="kpi"><small>B</small><b>${y}</b></div></div></div>`;
    const sel = `<label>Compare <b>${esc(A.label)}</b> (A) with <select data-chg="clcmp" data-id="${esc(A.id)}" aria-label="Second session">${others.map(o => `<option value="${esc(o.id)}"${o.id === B.id ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select> (B)</label>`;
    return head("client", "Compare sessions", `<a class="btn" href="#/client/${esc(A.id)}">‹ ${esc(A.label)}</a> <a class="btn" href="#/client">All sessions</a>`) + `<div class="wm">Percent columns share each session's own total, so sessions of different length can be compared. Change is B minus A, in percentage points.</div>`
      + card("Choose sessions", `<div class="ctrlrow">${sel}</div>`, "client")
      + `<div class="grid g4">${kp("Clips", da.length, db.length)}${kp("Clip time", mmss(tot(da)), mmss(tot(db)))}${kp("Offense clips", da.length - side(da), db.length - side(db))}${kp("Defense clips", side(da), side(db))}</div>`
      + card("Where the two sessions differ", tbl(rows.filter(r => !isDef(r.k)), "Offense") + tbl(rows.filter(r => isDef(r.k)), "Defense"), "client");
  };
  H.inputs.clcmp = el => { const id = el.dataset.id; if (/^[\w.\-]{1,40}$/.test(id) && /^[\w.\-]{1,40}$/.test(el.value)) CMP[id] = el.value; K.render(); };
  const client = (a, b) => { sync(null, false); return a === "report" ? report(b) : a === "compare" && b ? compare(b) : a ? detail(a) : index(); };

  // ---------- actions
  const F = el => FK(el.dataset.id);
  H.acts.clpl = el => { const f = F(el), p = el.dataset.p, i = f.pl.indexOf(p); if (i >= 0) f.pl.splice(i, 1); else f.pl.push(p); S.lim[el.dataset.id] = 60; return "render"; };
  H.acts.clcsv = el => { const id = el.dataset.id, s = sessions().find(x => x.id === id); if (!s) return false; const fl = filt(data(s).clips, FK(id)), safe = v => /^[=+\-@\t\r]/.test(String(v)) ? "'" + v : v;
    const csv = toCsv([["Start", "End", "Category", "Quarter", "Zone", "Players", "Tags"]].concat(fl.map(c => [c[0], c[1], safe(c[2]), safe(c[3] || ""), safe(c[4] || ""), safe((c[5] || []).join("; ")), safe((c[6] || []).join("; "))])));
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv" }), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = ("clips-" + id).replace(/[^\w.\-]/g, "") + ".csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); if (H.toast) H.toast("Exported " + fl.length + " clips (the current filters)."); return false; };
  H.acts.clprint = () => { try { window.print(); } catch (e) {} return false; };
  H.acts.clplay = el => { const a = +el.dataset.s, b = +el.dataset.e; if (!isFinite(a) || !isFinite(b)) return false; PL[el.dataset.id] = [a, b]; return "render"; };
  H.acts.clstop = el => { delete PL[el.dataset.id]; return "render"; };
  H.acts.clstep = el => { const id = el.dataset.id, f = FK(id), s = sessions().find(x => x.id === id); if (!s || !PL[id]) return false; const fl = filt(data(s).clips, f), i = fl.findIndex(c => c[0] === PL[id][0] && c[1] === PL[id][1]), n = fl[i + (+el.dataset.d > 0 ? 1 : -1)]; if (n) PL[id] = [n[0], n[1]]; return "render"; };
  H.inputs.clvid = el => { const v = el.value.trim(), ok = v ? okVideo(v) : ""; if (v && !ok) { S.msg[el.dataset.id] = "Video links must start with https://"; } else { vset(el.dataset.id, { url: ok }); S.msg[el.dataset.id] = ok ? "Video link saved." + (ytId(ok) ? "" : " This site cannot play inside the page, so clips open it in a new tab.") : ""; } K.render(); };
  H.inputs.clvoff = el => { vset(el.dataset.id, { off: Math.max(-3600, Math.min(3600, Math.round(+el.value || 0))) }); K.render(); };
  H.acts.clside = el => { const k = el.dataset.k; F(el).side = k === "off" || k === "def" ? k : ""; S.lim[el.dataset.id] = 60; return "render"; };
  H.acts.cldim = el => { const d = el.dataset.d; if (DK.indexOf(d) < 0) return false; F(el).dim = d; return "render"; };
  H.acts.clbar = el => { const f = F(el), d = el.dataset.d, k = el.dataset.k; if (DK.indexOf(d) < 0 || typeof k !== "string") return false;
    if (d === "pl") { const i = f.pl.indexOf(k); if (i >= 0) f.pl.splice(i, 1); else f.pl.push(k); } else f[d] = f[d] === k ? "" : k;
    S.lim[el.dataset.id] = 60; return "render"; };
  H.acts.clcell = el => { const f = F(el), p = el.dataset.p, k = el.dataset.k; if (f.cat === k && f.pl.length === 1 && f.pl[0] === p) { f.cat = ""; f.pl = []; } else { f.cat = k; f.pl = [p]; } S.lim[el.dataset.id] = 60; return "render"; };
  H.inputs.clord = el => { F(el).ord = el.value === "asc" ? "asc" : "desc"; K.render(); };
  H.inputs.clmin = el => { const n = Math.max(1, Math.min(50, Math.floor(+el.value) || 1)); F(el).min = n; K.render(); };
  H.acts.clreset = el => { S.filter[el.dataset.id] = null; S.lim[el.dataset.id] = 60; return "render"; };
  H.acts.clmore = el => { S.lim[el.dataset.id] = (S.lim[el.dataset.id] || 60) + 60; return "render"; };
  H.inputs.clcat = el => { F(el).cat = el.value; S.lim[el.dataset.id] = 60; K.render(); };
  H.inputs.clq = el => { F(el).q = el.value; S.lim[el.dataset.id] = 60; K.render(); };
  H.inputs.clurl = el => { const id = el.dataset.id, u = obj(urls()); const v = el.value.trim(); if (v) u[id] = v; else delete u[id]; ls.set(SRC, u); };
  H.inputs.cltype = () => {};
  const okUrl = v => { try { const u = new URL(v); return u.protocol === "https:" && u.hostname === "docs.google.com" && /^\/spreadsheets\//.test(u.pathname) ? u.href : ""; } catch (e) { return ""; } };
  const sync = async (id, force) => {
    const u = obj(urls()), sy = obj(syncs()), ids = id ? [id] : Object.keys(u).filter(k => sessions().some(s => s.id === k)); let did = false;
    for (const k of ids) {
      if (S.busy[k]) continue; const link = okUrl(u[k]); if (!link) { if (u[k] && force) { S.msg[k] = "Only https links from docs.google.com/spreadsheets are accepted."; K.render(); } continue; }
      if (!force && ((obj(sy[k]).ts && Date.now() - obj(sy[k]).ts < SYNC_MS) || (S.fail[k] && Date.now() - S.fail[k] < SYNC_MS))) continue;
      did = true; S.busy[k] = true; const ac = typeof AbortController === "function" ? new AbortController() : null, to = setTimeout(() => ac && ac.abort(), 10000);
      try {
        const r = await fetch(link, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: ac ? ac.signal : undefined });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const txt = await r.text(); if (txt.length > MAXCSV) throw new Error("file too large");
        if (/^\s*<(!doctype|html)/i.test(txt)) throw new Error("the link is not a published CSV");
        const n = normalize(parseAny(txt)); if (!n.ok) throw new Error("no valid clips found (needs Inicio, Fin, Categoría, Descriptores)");
        const cur = obj(syncs()); cur[k] = { csv: txt, ts: Date.now() }; if (ls.set(SYNC, cur)) S.msg[k] = "Synced " + n.clips.length + " clips" + (n.bad ? ", " + n.bad + " rows skipped" : "") + "."; else S.msg[k] = "Synced but could not be saved (storage full).";
        delete CACHE[k];
      } catch (e) { S.fail[k] = Date.now(); S.msg[k] = "Sync failed (" + (e && e.name === "AbortError" ? "timeout" : (e && e.message) || "network") + "). Showing the last saved copy."; }
      clearTimeout(to); S.busy[k] = false;
    }
    if (did) K.render();
  };
  H.acts.clsync = el => { sync(el.dataset.id, true); return false; };
  H.acts.clsyncall = () => { sync(null, true); return false; };
  H.acts.cldel = el => { const id = el.dataset.id; ls.set(EXTRA, extras().filter(x => x.id !== id)); const u = obj(urls()); delete u[id]; ls.set(SRC, u); const sy = obj(syncs()); delete sy[id]; ls.set(SYNC, sy); delete CACHE[id]; return "render"; };
  const decode = buf => { const u = new Uint8Array(buf); if (u.length > 1 && u[0] === 0xFF && u[1] === 0xFE) return new TextDecoder("utf-16le").decode(buf); if (u.length > 1 && u[0] === 0xFE && u[1] === 0xFF) return new TextDecoder("utf-16be").decode(buf); try { return new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch (e) { return new TextDecoder("windows-1252").decode(buf); } };
  // ---------- Excel (.xlsx) to CSV text, no libraries: zip directory + DecompressionStream + XML
  const xlsxCsv = async buf => { const u = new Uint8Array(buf), dv = new DataView(buf); let e = -1; for (let i = u.length - 22; i >= Math.max(0, u.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; } if (e < 0) throw 0;
    const n = dv.getUint16(e + 10, true); let o = dv.getUint32(e + 16, true); const ent = {};
    for (let k = 0; k < n && k < 200; k++) { if (dv.getUint32(o, true) !== 0x02014b50) throw 0; const m = dv.getUint16(o + 10, true), cs = dv.getUint32(o + 20, true), us = dv.getUint32(o + 24, true), nl = dv.getUint16(o + 28, true), xl = dv.getUint16(o + 30, true), cl = dv.getUint16(o + 32, true), lo = dv.getUint32(o + 42, true), nm = new TextDecoder().decode(u.subarray(o + 46, o + 46 + nl)); ent[nm] = { m, cs, us, lo }; o += 46 + nl + xl + cl; }
    const rdf = async nm => { const z = ent[nm]; if (!z || z.us > 8e6) return null; const lo = z.lo, st = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), raw = u.subarray(st, st + z.cs); if (z.m === 0) return new TextDecoder().decode(raw);
      if (z.m !== 8 || typeof DecompressionStream === "undefined") throw 0; const s = new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw")); return new TextDecoder().decode(await new Response(s).arrayBuffer()); };
    const xml = s => new DOMParser().parseFromString(s, "application/xml"), sh = Object.keys(ent).filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.replace(/\D/g, "")) - parseInt(b.replace(/\D/g, "")))[0]; if (!sh) throw 0;
    const sst = await rdf("xl/sharedStrings.xml"), SS = sst ? [...xml(sst).getElementsByTagName("si")].map(si => [...si.getElementsByTagName("t")].map(x => x.textContent).join("")) : [];
    const doc = xml(await rdf(sh)), col = r => { let c = 0; for (const ch of r.replace(/\d/g, "")) c = c * 26 + ch.charCodeAt(0) - 64; return c - 1; }, out = [];
    [...doc.getElementsByTagName("row")].slice(0, 20000).forEach(rw => { const row = []; [...rw.getElementsByTagName("c")].forEach(c => { const i = col(c.getAttribute("r") || "A1"); if (i > 60) return; const ty = c.getAttribute("t"), v = c.getElementsByTagName("v")[0], isv = c.getElementsByTagName("is")[0]; let x = "";
        if (ty === "s" && v) x = SS[+v.textContent] || ""; else if (ty === "inlineStr" && isv) x = isv.textContent; else if (v) { x = v.textContent; const nv = +x; if (ty !== "str" && nv > 0 && nv < 1 && /\./.test(x)) { const sec = Math.round(nv * 86400); x = Math.floor(sec / 3600) + ":" + String(Math.floor(sec % 3600 / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0"); } } row[i] = x; });
      out.push(Array.from(row, v => v == null ? "" : v)); });
    return out.map(r => r.map(v => /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v).join(",")).join("\n"); };
  H.inputs.clfile = el => {
    const f = el.files && el.files[0]; if (!f) return; const type = (el.closest("label").querySelector("select") || {}).value || "post";
    const done = m => { S.msg._file = m; el.value = ""; K.render(); };
    if (f.size > MAXCSV) return done("That file is too large (limit 2 MB).");
    const rd = new FileReader(); rd.onerror = () => done("The file could not be read.");
    rd.onload = () => { const go = txt0 => { try {
      PT = false; let txt = txt0; const rows = parseAny(txt), n = normalize(rows); if (!n.ok && rows[0] && /play ?type/i.test(String(rows[0][0] || "")) && /call|code/i.test(rows[0].join(" "))) return done("This looks like a list of play calls (Play Type, Code, Set, Call), not a clip export. Clips need Inicio, Fin, Categoría and Descriptores."); if (!n.ok) return done("No valid clips found. A CSV needs the columns Inicio, Fin, Categoría, Descriptores. An XML needs instances with start, end and code."); if (isXml(txt)) txt = toCsv(rows);
      const ex = extras(), all = sessions().length; if (ex.length >= 12) return done("Too many loaded files. Remove one first.");
      const label = clean(f.name.replace(/\.[^.]+$/, "")).slice(0, 60) || "Loaded file", id = "X" + Date.now().toString(36) + ex.length;
      ex.push({ id, type: ["post", "pre", "training"].indexOf(type) >= 0 ? type : "post", label, team: "", csv: txt });
      const seen = {}; let dup = 0, nocat = 0, long = 0; n.clips.forEach(c => { const k = c[0] + "|" + c[1] + "|" + c[2]; if (seen[k]) dup++; seen[k] = 1; if (c[2] === "(none)") nocat++; if (c[1] - c[0] > 120) long++; });
      const warn = [(n.trunc || PT) ? "only the first " + n.clips.length + " rows were read, split the file to load the rest" : "", dup ? dup + " duplicate clip" + (dup > 1 ? "s" : "") : "", nocat ? nocat + " without category" : "", long ? long + " longer than 2 minutes" : ""].filter(Boolean);
      done(ls.set(EXTRA, ex) ? "Loaded " + n.clips.length + " clips" + (n.bad ? ", " + n.bad + " rows skipped (empty time or end before start)" : "") + "." + (warn.length ? " Check: " + warn.join(", ") + "." : "") : "Could not save the file (storage full).");
    } catch (e) { done("The file could not be read."); } };
      if (/\.xlsx$/i.test(f.name)) xlsxCsv(rd.result).then(go, () => done("The Excel file could not be read. Save it as .xlsx or export it as CSV.")); else go(decode(rd.result)); };
    rd.readAsArrayBuffer(f);
  };
  return { client };
});
