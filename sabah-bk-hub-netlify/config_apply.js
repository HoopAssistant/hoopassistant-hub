/* Applies config.js to the data and to the colours. Loaded after the data files and before app.js. */
(function () {
  var C = window.HUB_CONFIG || {}, H = window.HUB;
  if (!H) return;
  var s = function (v, d, n) { return typeof v === "string" && v.trim() ? v.replace(/[<>&"]/g, "").trim().slice(0, n || 60) : d; };
  var hex = function (v, d) { return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d; };
  var club = H.club || (H.club = {});
  var B = {}; try { B = JSON.parse(localStorage.getItem("sbk_brand") || "{}") || {}; } catch (e) { B = {}; } if (typeof B !== "object") B = {};
  club.name = s(B.name, s(C.name, club.name || "Team")); club.short = s(B.short, s(C.short, club.short || "TM", 4), 4).toUpperCase();
 
  club.city = s(C.city, club.city || ""); club.league = s(C.league, club.league || ""); club.season = s(C.season, club.season || "", 12); club.coach = s(C.coach, club.coach || "");
  (H.teams || []).forEach(function (t) { if (t.id === "SBK") t.name = club.name; });
  var c = C.colors || {}, r = document.documentElement.style;
  [["accent", "--gold", "#c9a227"], ["navy", "--navy", "#0e1a2b"], ["blue", "--blue", "#2f5bd0"], ["green", "--green", "#1a7d52"], ["red", "--red", "#c4404a"]].forEach(function (x) { r.setProperty(x[1], hex(B[x[0]], hex(c[x[0]], x[2]))); });
  var lg = ""; try { lg = localStorage.getItem("sbk_logo") || ""; } catch (e) {}
  H.logo = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(lg) && lg.length < 300000 ? lg : "";
  try { H.lang = localStorage.getItem("sbk_lang") === "es" ? "es" : "en"; } catch (e) { H.lang = "en"; }
  H.demo = C.demo !== false;
  H.brand = { footer: s(C.footer, "HoopAssistant", 40), site: s(C.site, "HoopAssistant demo", 60) };
  document.title = club.name + " Hub · " + H.brand.site;
})();
