/* Lineup insights, team comparison, game plan draft, post game report, dashboard alerts, CSV export of tables, demo ribbon. */
window.HUB.V2s.push(function (K) {
  const { esc, H, card, kpi, head } = K, RL = H.R, RX = H.real, V = H.v2, A = V.arch;
  const { f1, f0 } = V;
  const CODE = /^\w{1,8}$/, nmT = c => (RX.teams[c] || {}).name || c, lastN = n => String(n || "").split(" ").slice(-1)[0];
  const mmss = sec => Math.floor(sec / 60) + ":" + String(Math.round(sec % 60)).padStart(2, "0");
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);

  // ---------- best and worst five man units (5+ minutes)
  const lineupIns = code => { const U = (RX.lineups || []).filter(u => u[0] === code && u[2] >= 300); if (U.length < 4) return "";
    const n40 = u => (u[3] - u[4]) / u[2] * 2400, S = U.slice().sort((a, b) => n40(b) - n40(a)), nmI = pid => lastN(RL.name(pid));
    const rows = L => L.map(u => `<tr><td>${u[1].map(nmI).join(" · ")}</td><td class="n">${mmss(u[2])}</td><td class="n">${u[3]}:${u[4]}</td><td class="n ${n40(u) < 0 ? "l" : "w"}"><b>${n40(u) > 0 ? "+" : ""}${f1(n40(u))}</b></td></tr>`).join("");
    const h = t => `<tr><th>${t}</th><th class="n">MIN</th><th class="n">SCORE</th><th class="n">NET / 40</th></tr>`;
    return card("Best and worst units · 5 minutes or more", `<div class="grid g2"><div><table class="dense">${h("BEST 3")}${rows(S.slice(0, 3))}</table></div><div><table class="dense">${h("WORST 3")}${rows(S.slice(-3).reverse())}</table></div></div><p class="note">Net points per 40 minutes. ${U.length} units reach 5 minutes, so one or two games can swing these a lot.</p>`, "scrape"); };
  V.lineupIns = lineupIns;

  // ---------- compare two teams
  const TC = [["Offensive rating", "ortg"], ["Defensive rating", "drtg", 1], ["Net rating", "net"], ["Pace", "pace", 0, 1], ["eFG%", "efg"], ["Turnover %", "tov", 1], ["Offensive rebound %", "orb"], ["Free throw rate", "ftr"], ["3P rate", "tpar", 0, 1], ["3P%", "tpp"], ["FT%", "ftp"], ["Assist %", "ast_pct"],
    ["Opponent eFG%", "oefg", 1], ["Opponent turnover %", "otov"], ["Opponent off. rebound %", "oorb", 1], ["Opponent FT rate", "oftr", 1]];
  H.inputs.tca = el => { const a = String(el.value), b = location.hash.split("/")[3] || ""; if (CODE.test(a)) location.hash = "#/teamcmp/" + a + (CODE.test(b) ? "/" + b : ""); };
  H.inputs.tcb = el => { const b = String(el.value), a = location.hash.split("/")[2] || ""; if (CODE.test(b)) location.hash = "#/teamcmp/" + (CODE.test(a) ? a + "/" + b : b); };
  const top3 = c => RL.players(c).filter(p => p.min >= 8).sort((a, b) => b.pts - a.pts).slice(0, 3);
  const teamcmp = (a, b) => { const L = RL.league(), ok = c => c && RX.teams[c] && L[c], opts = sel => `<option value="">Choose a team</option>` + Object.keys(RX.teams).sort((x, y) => nmT(x) < nmT(y) ? -1 : 1).map(c => `<option value="${c}" ${sel === c ? "selected" : ""}>${esc(nmT(c))}</option>`).join("");
    let body = `<p class="wm">Pick two teams to see them side by side.</p>`;
    if (ok(a) && ok(b)) { let wa = 0, wb = 0, n = 0;
      const rows = TC.map(([l, k, inv, neu]) => { const va = +L[a][k] || 0, vb = +L[b][k] || 0, ba = neu || va === vb ? 0 : ((va > vb) !== !!inv) ? 1 : 2; if (!neu) { n++; if (ba === 1) wa++; else if (ba === 2) wb++; } const mx = Math.max(Math.abs(va), Math.abs(vb), 1) * 1.1;
        const cell = (v, c, w) => `<div class="${ba === w ? "win" : ""}"><b>${f1(v)}</b><div class="pbr"><i style="width:${Math.max(2, 100 * Math.abs(v) / mx).toFixed(0)}%;background:${ba === w ? "#0e1a2b" : "#a59d8e"}"></i></div><em>#${RL.rank(k, c)}</em></div>`; return `<div class="cmpr"><span>${l}</span>${cell(va, a, 1)}${cell(vb, b, 2)}</div>`; }).join("");
      const pl = c => top3(c).map(p => `<div class="tcp"><b>${esc(p.name)}</b> <small class="mut">${f1(p.pts)} pts · ${f1(p.reb)} reb · ${f1(p.ast)} ast</small><div>${A.archTag(p, false)}</div></div>`).join("");
      body = `<div class="grid g4">${kpi(nmT(a), wa + " of " + n, "g")}${kpi(nmT(b), wb + " of " + n, "g")}${kpi("Games", L[a].gp + " and " + L[b].gp)}</div><div class="cmpt"><div class="cmph"><span></span>${[a, b].map(c => `<div><b><a class="lnk" href="#/team/${c}">${esc(nmT(c))}</a></b><small class="mut">${L[c].gp} ${L[c].gp === 1 ? "game" : "games"}</small></div>`).join("")}</div>${rows}</div>
      <div class="grid g2" style="margin-top:12px"><div><h3 class="sh">${esc(nmT(a))} · top scorers</h3>${pl(a)}</div><div><h3 class="sh">${esc(nmT(b))} · top scorers</h3>${pl(b)}</div></div><p class="wm">Highlighted: the better number. The small number is the rank among the ${Object.keys(L).length} teams. Pace and 3P rate are style, so they are not scored.</p>`; }
    return head("league", "Compare teams", `<a class="btn" href="#/league">‹ League</a>`) + card("Side by side", `<div class="cmpsel"><label>Team A<select class="inp" data-chg="tca" aria-label="Team A">${opts(a)}</select></label><label>Team B<select class="inp" data-chg="tcb" aria-label="Team B">${opts(b)}</select></label></div>` + body, "scrape"); };

  // ---------- draft of the game plan from the numbers (only fills empty boxes)
  const gpDraft = code => { const L = RL.league(), T = L[code], U = L.SAB; if (!T) return null; const av = k => RL.leagueAvg(k), g = T.gp || 0, off = [], def = [], P = top3(code);
    const pc = v => f0(v) + "%";
    if (T.tpar >= av("tpar") + 4) def.push(`They shoot threes on ${pc(T.tpar)} of their shots (league ${pc(av("tpar"))}). Guard the arc first and close out under control.`);
    else if (T.tpar <= av("tpar") - 4) def.push(`They shoot few threes (${pc(T.tpar)} of their shots). Pack the paint and make them beat us from outside.`);
    if (T.orb >= av("orb") + 2) def.push(`They rebound ${pc(T.orb)} of their own misses. Box out every shot and send help only from the weak side.`);
    if (T.ftr >= av("ftr") + 5) def.push(`They get to the line (free throw rate ${f0(T.ftr)}). Defend without reaching and keep our feet moving.`);
    if (T.tov <= av("tov") - 2) def.push(`They protect the ball (${pc(T.tov)} turnovers). Do not gamble for steals, stay solid in the half court.`);
    else if (T.tov >= av("tov") + 2) def.push(`They give the ball away (${pc(T.tov)} turnovers). Pressure the ball and run after every steal.`);
    if (T.pace >= U.pace + 3) def.push(`They play faster than us (pace ${f1(T.pace)} against ${f1(U.pace)}). Get back first and make them score against a set defense.`);
    P.slice(0, 2).forEach(p => def.push(`Stop #${p.num} ${p.name} (${A.archOf(p).main[0]}, ${f1(p.pts)} points). Decide the coverage and who guards him.`));
    if (T.oefg >= av("oefg") + 2) off.push(`They allow ${pc(T.oefg)} eFG (league ${pc(av("oefg"))}). Take the first good shot and trust the offense.`);
    else if (T.oefg <= av("oefg") - 2) off.push(`Their defense holds teams to ${pc(T.oefg)} eFG. Be patient, move the ball and work for a better shot.`);
    if (T.oorb >= av("oorb") + 2) off.push(`Opponents rebound ${pc(T.oorb)} of their own misses against them. Send people to the glass.`);
    if (T.otov >= av("otov") + 2) off.push(`They force turnovers (${pc(T.otov)}). Value the ball, no loose passes and no dribbling into traffic.`);
    if (T.oftr >= av("oftr") + 5) off.push(`They foul (opponent free throw rate ${f0(T.oftr)}). Attack the rim and get to the line.`);
    if (T.drtg >= av("drtg") + 3) off.push(`Their defensive rating is ${f1(T.drtg)} (league ${f1(av("drtg"))}). Look for early offense before they set.`);
    if (!off.length) off.push("No clear weakness in the numbers yet. Watch video before deciding where to attack.");
    if (!def.length) def.push("Nothing stands out in their numbers yet. Watch video before deciding the coverage.");
    const tail = `\nDraft from ${g} ${g === 1 ? "game" : "games"}, a first read. Edit freely.`, fm = a => a.map(x => "• " + x).join("\n") + tail;
    return { off: fm(off), def: fm(def) }; };
  V.gpDraft = gpDraft;

  // ---------- post game report for one league game: #/gamerep/<gid>
  const gamerep = gid => { const g = RX.games.find(x => x.id === gid); if (!g) return `<div class="sb"><h2>Report not available</h2><p><a class="lnk" href="#/team/SAB">Back to our team</a></p></div>`;
    const tA = RL.teamGame(gid, g.a), tB = RL.teamGame(gid, g.b), W = g.sa > g.sb ? g.a : g.b, D = g.sa > g.sb ? tA : tB, Lz = g.sa > g.sb ? tB : tA, dt = new Date(g.date + "T12:00:00").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const q = (t, i) => t.q[i], FF = [["eFG%", "efg", 40, 0], ["Turnover %", "tov", 25, 1], ["Offensive rebound %", "orb", 20, 0], ["Free throw rate", "ftr", 15, 0]];
    const score = FF.map(([l, k, w, inv]) => { const d = (D.ff[k] - Lz.ff[k]) * (inv ? -1 : 1) * w; return { l, k, d, a: D.ff[k], b: Lz.ff[k] }; }).sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
    const decided = score.slice(0, 3).map(s => `${esc(nmT(W))} ${s.d >= 0 ? "won" : "lost"} the ${s.l.toLowerCase()} battle, ${f1(s.a)} to ${f1(s.b)}.`);
    const qs = [0, 1, 2, 3].map(i => (D.q[i] || 0) - (Lz.q[i] || 0)), bq = qs.indexOf(Math.max(...qs)); if (qs[bq] > 0) decided.push(`Best quarter for ${esc(nmT(W))}: Q${bq + 1}, +${qs[bq]}.`);
    const tp = (t) => RL.players(t.code).map(p => ({ p, r: p.log.find(r => r[0] === gid) })).filter(x => x.r).sort((x, y) => y.r[4] - x.r[4]).slice(0, 3).map(({ p, r }) => `<tr><td>#${esc(p.num)} <b>${esc(p.name)}</b></td><td class="n">${Math.round(r[3] / 60)}</td><td class="n"><b>${r[4]}</b></td><td class="n">${r[11] + r[12]}</td><td class="n">${r[13]}</td><td class="n">${r[5]}/${r[6]}</td></tr>`).join("");
    const bxr = (l, f) => `<tr><td>${l}</td><td class="n">${f(tA)}</td><td class="n">${f(tB)}</td></tr>`, pct = (m, a) => a ? Math.round(m / a * 100) : 0;
    const art = `<article class="rep" aria-label="Post game report"><header class="rhd"><div><small>${esc(H.club.name)} · POST GAME REPORT</small><h1>${esc(nmT(g.a))} ${g.sa} : ${g.sb} ${esc(nmT(g.b))}</h1><p>${esc(dt)} · ${esc(g.venue || "")}${g.city ? ", " + esc(g.city) : ""}${g.att ? " · " + g.att.toLocaleString("en") + " fans" : ""}</p></div><div class="rbrand"><b>${esc(H.club.short)}</b></div></header>
      <section><h3 class="rh n">What decided it</h3><ul class="rls">${decided.map(x => `<li>${x}</li>`).join("")}</ul></section>
      <section class="rcols"><div><h3 class="rh o">Quarters</h3><table class="rt"><tr><th></th><th class="n">Q1</th><th class="n">Q2</th><th class="n">Q3</th><th class="n">Q4</th><th class="n">T</th></tr><tr><td>${esc(nmT(g.a))}</td>${tA.q.map(v => `<td class="n">${v}</td>`).join("")}<td class="n"><b>${g.sa}</b></td></tr><tr><td>${esc(nmT(g.b))}</td>${tB.q.map(v => `<td class="n">${v}</td>`).join("")}<td class="n"><b>${g.sb}</b></td></tr></table>
        <h3 class="rh o" style="margin-top:12px">Four factors</h3><table class="rt"><tr><th></th><th class="n">${esc(nmT(g.a))}</th><th class="n">${esc(nmT(g.b))}</th></tr>${FF.map(([l, k]) => `<tr><td>${l}</td><td class="n">${f1(tA.ff[k])}</td><td class="n">${f1(tB.ff[k])}</td></tr>`).join("")}</table></div>
        <div><h3 class="rh d">Team line</h3><table class="rt"><tr><th></th><th class="n">${esc(nmT(g.a))}</th><th class="n">${esc(nmT(g.b))}</th></tr>${bxr("Field goals", t => `${t.fgm}/${t.fga} (${pct(t.fgm, t.fga)}%)`)}${bxr("Threes", t => `${t.tpm}/${t.tpa} (${pct(t.tpm, t.tpa)}%)`)}${bxr("Free throws", t => `${t.ftm}/${t.fta}`)}${bxr("Rebounds", t => t.or + t.dr + " (" + t.or + " off)")}${bxr("Assists", t => t.ast)}${bxr("Turnovers", t => t.to)}${bxr("Steals and blocks", t => t.stl + " and " + t.blk)}${bxr("Possessions", t => f1(t.poss))}${bxr("Points per 100", t => f0(t.ortg))}</table></div></section>
      <section class="rcols">${[tA, tB].map(t => `<div><h3 class="rh n">${esc(nmT(t.code))} · top three</h3><table class="rt"><tr><th>Player</th><th class="n">MIN</th><th class="n">PTS</th><th class="n">REB</th><th class="n">AST</th><th class="n">FG</th></tr>${tp(t)}</table></div>`).join("")}</section>
      <footer class="rft"><span>${esc(H.brand ? H.brand.footer : "HoopAssistant")} · Scouting and video analytics</span><span>Source: FIBA Basketball Champions League play by play and box score.</span></footer></article>`;
    return `<div class="rtool"><a class="btn" href="#/team/${esc(W === g.a ? g.a : g.b)}">‹ Team</a><button class="mbtn p" data-act="clprint">Print or save as PDF</button><span class="note">In the print window choose "Save as PDF".</span></div>` + art; };

  // ---------- staff tasks (saved in this browser, part of the backup)
  const tkGet = () => { try { const a = JSON.parse(localStorage.getItem("sbk_tasks") || "[]"); return Array.isArray(a) ? a.filter(x => x && typeof x.t === "string").slice(0, 60).map(x => ({ t: x.t.slice(0, 120), d: /^\d{4}-\d{2}-\d{2}$/.test(x.d || "") ? x.d : "", w: typeof x.w === "string" ? x.w.slice(0, 30) : "", x: !!x.x })) : []; } catch (e) { return []; } };
  const tkSet = a => { try { localStorage.setItem("sbk_tasks", JSON.stringify(a.slice(0, 60))); } catch (e) {} };
  const tasksPanel = () => { const dm = H.dm || ""; H.dm = ""; const L = tkGet(), today = new Date().toISOString().slice(0, 10), open = L.map((x, i) => ({ x, i })).filter(o => !o.x.x).sort((a, b) => (a.x.d || "9") < (b.x.d || "9") ? -1 : 1), done = L.filter(x => x.x).length;
    return `<div class="panel tasks"><h3>STAFF TASKS${open.length ? ` · ${open.length} open` : ""}</h3><ul>${open.map(({ x, i }) => `<li class="${x.d && x.d < today ? "late" : ""}"><button data-act="taskdone" data-i="${i}" aria-label="Mark done: ${esc(x.t)}">○</button> <span>${esc(x.t)}</span> <small>${esc(x.w)}${x.w && x.d ? " · " : ""}${esc(x.d)}</small> <button data-act="taskdel" data-i="${i}" aria-label="Delete task: ${esc(x.t)}">×</button></li>`).join("") || `<li class="wm">No open tasks.</li>`}</ul>
    <div class="tkadd"><input id="tkt" maxlength="120" placeholder="New task, e.g. Cut clips of the rival PNR" aria-label="Task"><input id="tkw" maxlength="30" placeholder="Who" aria-label="Who"><input id="tkd" type="date" aria-label="Due date"><button class="mbtn p" data-act="taskadd">Add</button></div><p class="note"><a href="#/weekly">Weekly report (print)</a> · <a href="#/dashboard" data-act="icsexp" role="button">Add dated tasks to Apple Calendar (.ics)</a>${dm ? ` <span role="status">${esc(dm)}</span>` : ""}</p>${done ? `<p class="note">${done} done. <a href="#/dashboard" data-act="taskclear" role="button">Clear done</a></p>` : ""}</div>`; };
  H.acts.taskadd = () => { const g = id => (document.getElementById(id) || {}).value || "", t = g("tkt").replace(/[<>]/g, "").trim().slice(0, 120); if (!t) return false; const L = tkGet(); L.push({ t, w: g("tkw").replace(/[<>]/g, "").trim().slice(0, 30), d: g("tkd"), x: false }); tkSet(L); return "render"; };
  H.acts.taskdone = el => { const L = tkGet(), i = +el.getAttribute("data-i"); if (L[i]) { L[i].x = true; tkSet(L); } return "render"; };
  H.acts.taskdel = el => { const L = tkGet(), i = +el.getAttribute("data-i"); if (L[i]) { L.splice(i, 1); tkSet(L); } return "render"; };
  H.acts.taskclear = () => { tkSet(tkGet().filter(x => !x.x)); return "render"; };
  // ---------- calendar file (.ics) for Apple Calendar: open tasks with a date, plus the next game if it has one
  const icsEsc = s => String(s).replace(/[\\;,]/g, m => "\\" + m).replace(/[\r\n]+/g, " ").slice(0, 160);
  const icsDay = (d, add) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + (add || 0)); return x.toISOString().slice(0, 10).replace(/-/g, ""); };
  H.acts.icsexp = () => { const ev = [], today = new Date().toISOString().slice(0, 10), stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    tkGet().filter(x => !x.x && x.d).forEach((x, i) => ev.push(["task" + i, x.d, "Task: " + x.t + (x.w ? " (" + x.w + ")" : "")]));
    (RX.games || []).filter(g => (g.a === "SAB" || g.b === "SAB") && g.sa == null && /^\d{4}-\d{2}-\d{2}$/.test(g.date || "") && g.date >= today).slice(0, 10).forEach((g, i) => ev.push(["game" + i, g.date, "Game: " + ((RX.teams[g.a === "SAB" ? g.b : g.a] || {}).name || "rival")]));
    if (!ev.length) { H.dm = "No dated tasks or games to export. Add a due date to a task first."; return "render"; }
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//HoopAssistant//Hub//EN", "CALSCALE:GREGORIAN"];
    ev.forEach(e => { L.push("BEGIN:VEVENT", "UID:" + e[0] + "-" + e[1] + "-" + stamp + "@hoopassistant", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + icsDay(e[1]), "DTEND;VALUE=DATE:" + icsDay(e[1], 1), "SUMMARY:" + icsEsc(e[2]), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc(e[2]), "TRIGGER:-P1D", "END:VALARM", "END:VEVENT"); });
    L.push("END:VCALENDAR"); const blob = new Blob([L.join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" }), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "hub-calendar.ics"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return false; };
  // ---------- alerts on the dashboard
  const alerts = () => { const out = [], SD = V.staffData || {}, av = SD.avGet ? SD.avGet() : {}, at = SD.atGet ? SD.atGet() : [];
    const lim = H.roster.filter(p => av[p.id] && (av[p.id].s === "l" || av[p.id].s === "o")); if (lim.length) out.push(["#/staff", `${lim.length} ${lim.length === 1 ? "player is" : "players are"} limited or out: ${lim.map(p => p.name).slice(0, 4).join(", ")}.`, "r"]);
    const today = new Date().toISOString().slice(0, 10), od = tkGet().filter(x => !x.x && x.d && x.d < today); if (od.length) out.push(["#/dashboard", `${od.length} staff ${od.length === 1 ? "task is" : "tasks are"} overdue: ${od.map(x => x.t).slice(0, 2).join(", ")}.`, "a"]);
    const code = V.nextRival && V.nextRival();
    if (code && RX.teams[code]) { const T = top3(code).filter(p => { const pp = A.ppGet(code + ":" + p.pid); return !pp.s && !pp.t; }); if (T.length) out.push(["#/team/" + code, `No plan yet for ${T.map(p => p.name).join(", ")} (${nmT(code)}).`, "a"]);
      const P = V.gpPlan && V.gpPlan(code); if (P && !String(P.off).trim() && !String(P.def).trim()) out.push(["#/gameplan", `The game plan against ${nmT(code)} is empty. Use "Draft from data" to start.`, "a"]); }
    const by = {}; at.forEach(r => { (by[r.p] = by[r.p] || []).push(r); }); Object.entries(by).forEach(([id, L]) => { const l5 = L.slice(-5), m = sum(l5, r => sum(Object.values(r.v), x => +x || 0) / Math.max(1, Object.keys(r.v).length)) / l5.length; const p = H.roster.find(x => String(x.id) === String(id)); if (p && m < 5) out.push(["#/staff", `Attitude average ${f1(m)} for ${p.name} over the last ${l5.length} ${l5.length === 1 ? "rating" : "ratings"}.`, "a"]); });
    return `<div class="panel alerts"><h3>BEFORE THE NEXT GAME</h3>${out.length ? `<ul>${out.slice(0, 6).map(([h, t, c]) => `<li class="${c}"><a href="${h}">${esc(t)} ›</a></li>`).join("")}</ul>` : `<p class="wm">All clear: nobody limited, plans started and attitude above 5.</p>`}</div>`; };
  V.alerts = () => alerts() + tasksPanel();

  // ---------- CSV export for every table with 3 or more rows (added after each render)
  const cleanCell = t => { t = String(t).replace(/\s+/g, " ").trim(); if (/^[=+@]/.test(t) || /^-(?!\d)/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  H.acts.tblcsv = el => { const w = el.nextElementSibling, tb = w && (w.matches("table") ? w : w.querySelector("table")); if (!tb) return false;
    const rows = [...tb.rows].map(r => [...r.cells].map(c => cleanCell(c.innerText)).join(",")); const blob = new Blob(["\ufeff" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "table_" + ((location.hash.split("/")[1] || "hub").replace(/[^\w]/g, "") || "hub") + ".csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return false; };
  const brandReps = v => v.querySelectorAll("article.rep:not([data-br])").forEach(a => { a.setAttribute("data-br", "1");
    const rb = a.querySelector(".rhd .rbrand"); if (rb && H.logo) { const im = document.createElement("img"); im.src = H.logo; im.alt = esc(H.club.name) + " logo"; rb.textContent = ""; rb.appendChild(im); }
    if (!a.querySelector(".rfoot")) { const f = document.createElement("footer"); f.className = "rfoot"; const d = new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
      const l = document.createElement("span"); l.textContent = H.club.name + (H.club.season ? " · " + H.club.season : "") + (H.club.league ? " · " + H.club.league : ""); const r = document.createElement("span"); r.textContent = "Prepared with " + ((H.brand && H.brand.footer) || "HoopAssistant") + " · " + d; f.appendChild(l); f.appendChild(r); a.appendChild(f); } });
  const enhance = () => { const v = document.getElementById("view"); if (!v) return; brandReps(v); v.querySelectorAll("table.dense").forEach(t => { if (t.rows.length < 4 || t.closest(".rep,.rtool")) return; const host = t.parentElement && t.parentElement.classList.contains("tscroll") ? t.parentElement : t; const prev = host.previousElementSibling; if (prev && prev.classList.contains("csvb")) return;
      const b = document.createElement("a"); b.className = "csvb"; b.setAttribute("data-act", "tblcsv"); b.setAttribute("role", "button"); b.tabIndex = 0; b.textContent = "Export CSV"; host.insertAdjacentElement("beforebegin", b); }); };
  let pend = false; const mo = new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; try { enhance(); } catch (e) {} }); });
  window.addEventListener("load", () => { const v = document.getElementById("view"); if (v) { mo.observe(v, { childList: true, subtree: true }); enhance(); } });

  // ---------- demo ribbon
  window.addEventListener("load", () => { if (H.demo === false || document.getElementById("demoband")) return; const d = document.createElement("div"); d.id = "demoband"; d.className = "demoband"; d.innerHTML = `<b>DEMO</b> League numbers are real. Practice tagging, clips and goals are examples, not from a real club. <a data-act="about" tabindex="0" role="button">What is included ›</a>`; document.body.insertBefore(d, document.body.firstChild); });

  return { teamcmp, gamerep };
});
