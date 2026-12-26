/* Study Dost AI — v2 frontend.
 * Vanilla JS port of the "new study dost" redesign, wired to the original
 * FastAPI backend (/api/explain, /api/simpler, /api/practice).
 */
(function () {
  "use strict";

  var CFG = window.CC_CONFIG || {};
  var API_BASE = String(CFG.API_BASE || "").replace(/\/+$/, "");
  var API_KEY = CFG.API_KEY || "";

  var LSKEY = "study-dost-v1";
  var VIEWS = ["Ask", "History", "Saved"];
  var NAV_ICONS = ["sparkles", "history", "bookmark"];
  var SUBJECTS = ["Physics", "Biology", "Chemistry", "Math"];
  var MODES = ["International", "Bangladesh", "India"];
  var MODE_SUFFIX = { International: "", Bangladesh: " \u00b7 NCTB", India: " \u00b7 NCERT" };
  var THEMES = ["Paper", "Lilac", "Mint", "Peach", "Midnight"];
  var LEVELS = ["Easy", "Medium", "Hard"];
  var COUNTRY_API = { International: "Default", Bangladesh: "Bangladesh", India: "India" };
  var THEME_FROM_INDEX = ["Paper", "Mint", "Peach", "Lilac", "Midnight"];
  var TITLES = [
    "Newton\u2019s laws", "Photosynthesis", "Chemical reactions", "Pythagorean theorem",
    "Speed and velocity", "Osmosis", "Atomic structure", "Quadratic equations",
  ];

  // ====================================================================
  // Small helpers
  // ====================================================================
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function today() {
    var d = new Date();
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  }

  function mapCountry(c) {
    return (c === "Bangladesh" || c === "India") ? c : "International";
  }

  // ====================================================================
  // Icons (inline, lucide-style)
  // ====================================================================
  var ICONS = {
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
    sparkles: '<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0L14.06 8.5A2 2 0 0 0 15.5 9.94l6.14 1.58a.5.5 0 0 1 0 .96L15.5 14.06a2 2 0 0 0-1.44 1.44l-1.58 6.13a.5.5 0 0 1-.96 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
    shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
    upRight: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
    left: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.4 5.6a9 9 0 0 1 0 12.7"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    loader: '<path d="M21 12a9 9 0 1 1-6.2-8.56"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17.04 19a1 1 0 0 1-1.65.9L12 16.5l-3.39 3.4a1 1 0 0 1-1.65-.9l1.56-6.11"/>',
    listOrdered: '<line x1="10" x2="21" y1="6" y2="6"/><line x1="10" x2="21" y1="12" y2="12"/><line x1="10" x2="21" y1="18" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
    square: '<rect x="3" y="3" width="18" height="18" rx="2"/>',
  };

  function icon(name, size, fill, stroke, cls) {
    var body = ICONS[name] || "";
    return '<svg class="' + (cls || "lucide") + '" width="' + size + '" height="' + size +
      '" viewBox="0 0 24 24" fill="' + (fill || "none") + '" stroke="' + (stroke || "currentColor") +
      '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      body + "</svg>";
  }

  // ====================================================================
  // SVG art, ported verbatim from art.tsx
  // ====================================================================
  var star = "M0 -8Q1 -1 7 0Q1 1 0 8Q-1 1 -7 0Q-1 -1 0 -8Z";

  function book() {
    return '<svg width="46" height="44" viewBox="0 0 52 48" fill="none" stroke="#352464" stroke-width="2" stroke-linejoin="round" aria-hidden="true">' +
      '<path fill="#9670ff" d="M26 15Q16 9 3 10L5 39Q16 38 26 44Q35 38 47 39L50 10Q37 9 26 15Z"/>' +
      '<path fill="#d5c6ff" d="M26 13Q18 6 6 6L8 34Q18 34 26 40Q35 34 44 34L46 6Q34 6 26 13Z"/>' +
      '<path d="M26 13V40" stroke="#9273ed"/>' +
      '<path stroke-linecap="round" stroke-width="3.5" d="M17 20v2M35 20v2"/>' +
      '<path d="M22 25q4 6 8 0" stroke-linecap="round"/>' +
      '<path stroke="#f3979b" stroke-width="3" stroke-linecap="round" d="M13 25h3M36 25h3"/>' +
      "</svg>";
  }

  function doodles() {
    return '<svg class="planet" viewBox="0 0 164 130" fill="none" stroke="#7861d6" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">' +
      '<g transform="rotate(-27 73 62)">' +
      '<path d="M46 52C47 24 101 23 102 61S45 100 46 52Z" fill="#e8deff"/>' +
      '<path d="M48 47Q63 57 89 48M63 78q18 5 31 -2" stroke="#ae95f7"/>' +
      '<path d="M45 52C-21 61 33 75 76 73S155 59 102 53M45 58C19 62 53 65 78 64S126 59 102 58" fill="#faf8ff"/>' +
      "</g>" +
      '<path d="' + star + '" transform="translate(36 23) scale(1.2)"/>' +
      '<path d="' + star + '" transform="translate(119 85)" fill="#ad8cf7"/>' +
      '<path d="M12 54l6 6m-6 0 6-6M97 12l3 7m2-6-7 5M64 108h.5"/>' +
      '<path d="M49 95Q58 108 84 99T131 106" stroke-width="1.6" stroke-dasharray="3 6"/>' +
      "</svg>" +
      '<svg class="bulb" viewBox="0 0 160 140" fill="none" stroke="#52402b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<g transform="rotate(19 87 62)">' +
      '<path d="M76 81C77 68 59 65 61 45C64 11 115 13 115 47C115 64 101 68 99 82Z" fill="#ffdb69"/>' +
      '<path d="M70 47Q70 36 81 32" stroke="white" stroke-width="4"/>' +
      '<path d="M84 79C87 64 73 48 80 49Q86 49 88 60C92 41 100 48 94 57Q90 64 90 80" stroke-width="1.9"/>' +
      '<path d="M76 80L99 79L97 92Q86 106 78 92Z" fill="#d2c2fc"/>' +
      '<path d="M76 87l23-3M78 93l19-3"/>' +
      '<path stroke="#ecaa21" stroke-width="3.5" d="M47 48l-10 1M55 24l-8-8M78 13l-2-9M104 13l5-9M126 31l11-6M126 54l11 3"/>' +
      "</g>" +
      '<path d="M74 97C69 125 21 134 31 110S73 138 5 132" stroke-dasharray="4 6" stroke-width="1.7" stroke="#9576df"/>' +
      '<path d="' + star + '" transform="translate(129 98) scale(1.2)" stroke="#9873eb"/>' +
      "</svg>";
  }

  var SKETCHES = [
    '<g><g transform="rotate(38 50 43)">' +
      '<path d="M38 47Q23 56 27 74L42 64M63 46Q78 55 74 74L60 64" fill="#75adff"/>' +
      '<path d="M39 65Q26 28 51 4Q75 27 62 65Z" fill="#f8fcff"/>' +
      '<path d="M38 25Q51 28 64 25Q60 12 51 4Q41 15 38 25Z" fill="#79b5ff"/>' +
      '<circle cx="51" cy="40" r="8" fill="#abd5ff"/>' +
      '<path d="M47 39l3-3" stroke="white"/>' +
      '<path d="M43 65v5h16v-5" fill="#79b5ff"/>' +
      '<path d="M45 74L42 85L51 79L55 87L58 74" fill="#ffd774"/>' +
      "</g>" +
      '<path d="' + star + '" transform="translate(22 22)"/>' +
      '<path d="M62 73h10m-5-5v10M8 64l11-6M26 82l4-6M41 13h.5"/></g>',
    '<g><path fill="#91dca2" d="M23 66C5 27 53 31 77 8C84 46 64 82 23 66Z"/>' +
      '<path fill="#b6eebb" d="M23 66Q46 55 77 8Q83 73 23 66Z"/>' +
      '<path d="M11 81Q19 68 44 53T77 9M32 61q-5-9 1-19M45 52l3-18M45 53q10 2 19-3M57 43l11-4M9 33l7 4M22 20l3 8M35 16l-1 6"/>' +
      '<path d="' + star + '" transform="translate(80 65)"/></g>',
    '<g transform="rotate(12 45 45)">' +
      '<path d="M36 19V39L14 72Q10 82 24 82H76Q85 81 81 71L58 38V19Z" fill="#fffaf3"/>' +
      '<path d="M27 52Q36 47 48 52T69 53L81 72Q85 83 73 82H23Q10 82 14 72Z" fill="#ffb487"/>' +
      '<rect x="30" y="11" width="34" height="9" rx="4" fill="#ffd2af"/>' +
      '<path d="M37 30h8M37 37h5M25 70l6-10"/>' +
      '<circle cx="46" cy="63" r="3" fill="white"/>' +
      '<circle cx="59" cy="71" r="4" fill="white"/>' +
      '<circle cx="18" cy="35" r="4"/><circle cx="73" cy="23" r="5"/><circle cx="65" cy="5" r="2"/>' +
      '<path d="' + star + '" transform="translate(85 41)"/></g>',
    '<g transform="rotate(-8 52 48)">' +
      '<path d="M18 73L20 14L88 74Z" fill="#d1baff"/>' +
      '<path d="M31 61V39L56 61Z" fill="#faf8ff"/>' +
      '<path d="M18 61h6M19 52h4M19 43h6M19 34h4M36 73v-5M45 73v-4M54 73v-5M63 73v-4M72 73v-5M51 21q11-5 14 8M60 28l5 3 2-6"/>' +
      '<path d="' + star + '" transform="translate(81 20)"/>' +
      '<path d="M4 47h6M7 44v6"/></g>',
  ];

  function sketch(i) {
    return '<svg viewBox="0 0 110 90" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (SKETCHES[i] || "") + "</svg>";
  }

  // ====================================================================
  // Rich rendering: markdown + sanitize + KaTeX + highlight.js
  // ====================================================================
  function renderRich(el, text) {
    el.innerHTML = "";
    var raw = String(text || "");
    var html;
    if (window.marked && window.DOMPurify) {
      try {
        window.marked.setOptions({ breaks: true, gfm: true });
        html = window.DOMPurify.sanitize(window.marked.parse(raw));
      } catch (e) { html = escapeHtml(raw).replace(/\n/g, "<br/>"); }
    } else {
      html = escapeHtml(raw).replace(/\n/g, "<br/>");
    }
    el.innerHTML = html;

    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false },
            { left: "\\(", right: "\\)", display: false },
            { left: "\\[", right: "\\]", display: true },
          ],
          throwOnError: false,
          ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"],
        });
      } catch (e) {}
    }

    if (window.hljs) {
      qsa("pre code", el).forEach(function (block) {
        try { window.hljs.highlightElement(block); } catch (e) {}
      });
    }
  }

  // ====================================================================
  // API
  // ====================================================================
  // The backend gives up within its retry budget (45 seconds by
  // default); the page waits a little longer, then stops instead of
  // hanging forever on a stalled connection.
  var API_TIMEOUT_MS = 60000;

  function apiPost(path, body) {
    if (!API_BASE) return Promise.reject(new Error("API_BASE not configured. Edit config.js."));
    var headers = { "Content-Type": "application/json" };
    if (API_KEY) headers["X-API-Key"] = API_KEY;
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, API_TIMEOUT_MS) : null;
    var options = { method: "POST", headers: headers, body: JSON.stringify(body) };
    if (controller) options.signal = controller.signal;
    return fetch(API_BASE + path, options)
      .catch(function (err) {
        if (err && err.name === "AbortError") {
          throw new Error("That took too long, so I stopped waiting. Please try again.");
        }
        throw new Error("Could not connect. Please try again.");
      })
      .then(function (res) {
        return res.json().catch(function (err) {
          // The timeout can also fire while the answer is still
          // arriving; that is still a timeout, not an empty answer.
          if (err && err.name === "AbortError") {
            throw new Error("That took too long, so I stopped waiting. Please try again.");
          }
          return null;
        }).then(function (data) {
          if (!res.ok) {
            var msg = (data && (data.error || data.detail)) || "Request failed (" + res.status + ").";
            // A validation failure comes back as a list of problems,
            // not one message; show the problems, not raw JSON. Each
            // problem is either an object with a msg or a plain string.
            if (Array.isArray(msg)) {
              var parts = msg.map(function (item) {
                if (typeof item === "string") return item.trim();
                return item && typeof item.msg === "string" ? item.msg : "";
              }).filter(Boolean);
              parts = parts.filter(function (part, index) {
                return parts.indexOf(part) === index;
              });
              msg = parts.length ? parts.join(" ") : "Request failed (" + res.status + ").";
            }
            throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
          }
          return data;
        });
      })
      .then(function (data) { if (timer) clearTimeout(timer); return data; },
            function (err) { if (timer) clearTimeout(timer); throw err; });
  }

  // ====================================================================
  // State
  // ====================================================================
  var prefs = { entries: [], theme: "Paper", mode: MODES[0], simple: false, xp: 0, day: 0, streak: 0 };
  var view = "Ask", id = 0, question = "", busy = false, busyKind = "", error = "";
  var sheet = "", batch = 0, easy = false, level = -1, show = false, listening = false, answer = "";
  var recog = null;
  var rich = [];

  function lsGet(k) {
    try {
      var v = localStorage.getItem(k);
      return v == null ? null : JSON.parse(v);
    } catch (e) { return null; }
  }

  function persist() {
    try {
      localStorage.setItem(LSKEY, JSON.stringify(prefs));
    } catch (e) {
      error = "Browser storage is full. Clear some history to save more lessons.";
      render();
    }
  }

  function normalizePractice(p) {
    var out = [null, null, null];
    if (Array.isArray(p)) {
      for (var i = 0; i < 3; i++) {
        if (Array.isArray(p[i]) && p[i].length >= 2) out[i] = [String(p[i][0]), String(p[i][1])];
      }
    }
    return out;
  }

  function normalizeEntries(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map(function (e) {
      e = e || {};
      return {
        id: Number(e.id) || Date.now(),
        title: String(e.title || ""),
        mode: mapCountry(e.mode),
        subject: String(e.subject || "General"),
        saved: !!e.saved,
        steps: String(e.steps || ""),
        analogy: String(e.analogy || ""),
        visual: String(e.visual || ""),
        simple: String(e.simple || ""),
        practice: normalizePractice(e.practice),
      };
    });
  }

  // One-time migration from the older storage keys ("studyDostV2" port and cc_* legacy).
  function convEntry(e, saved) {
    var ex = e.explanations || {};
    var practice = [null, null, null];
    var idx = { easy: 0, medium: 1, hard: 2 };
    if (e.practices && typeof e.practices === "object") {
      Object.keys(idx).forEach(function (k) {
        var p = e.practices[k];
        if (p && p.q) practice[idx[k]] = [String(p.q), (p.a || "") + "\n\n" + (p.s || "")];
      });
    } else if (e.practice && e.practice.problem) {
      var i = idx[String(e.practice.difficulty || "").toLowerCase()];
      if (i != null) {
        practice[i] = [String(e.practice.problem),
          (e.practice.answer || "") + "\n\n" + (e.practice.solution || "")];
      }
    }
    return {
      id: Number(e.id) || Date.now(),
      title: String(e.title || e.question || ""),
      mode: mapCountry(e.country || e.mode),
      subject: String(e.subject || "General"),
      saved: !!saved,
      steps: String((e.parts && e.parts[0]) || ex.step_by_step || ""),
      analogy: String((e.parts && e.parts[1]) || ex.real_world_analogy || ""),
      visual: String((e.parts && e.parts[2]) || ex.visual_cue || ""),
      simple: String((e.simpleParts && e.simpleParts[0]) || e.simpler || ""),
      practice: practice,
    };
  }

  function streakFromDays(days) {
    var set = new Set();
    (Array.isArray(days) ? days : []).forEach(function (s) {
      if (typeof s !== "string") return;
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
      if (m) set.add(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000);
    });
    if (!set.size) return { day: 0, streak: 0 };
    var last = 0;
    set.forEach(function (v) { if (v > last) last = v; });
    var n = 0;
    while (set.has(last - n)) n++;
    return { day: last, streak: today() - last <= 1 ? n : 0 };
  }

  function migrate() {
    var stats = lsGet("cc_stats_v1") || {};
    var v2 = lsGet("studyDostV2");
    var favs = lsGet("cc_favorites_v1");
    var hist = lsGet("cc_history_v2");
    var all = [];
    var push = function (e, saved) {
      if (e && typeof e === "object") {
        var c = convEntry(e, saved);
        if (c.title) all.push(c);
      }
    };
    if (v2 && Array.isArray(v2.lessons)) v2.lessons.forEach(function (l) { push(l, !!(l && l.saved)); });
    if (Array.isArray(favs)) favs.forEach(function (e) { push(e, true); });
    if (Array.isArray(hist)) hist.forEach(function (e) { push(e, false); });

    // Merge duplicates: one entry per title, saved wins.
    var byTitle = {};
    all.forEach(function (e) {
      var k = e.title.trim();
      if (!byTitle[k] || (e.saved && !byTitle[k].saved)) byTitle[k] = e;
    });
    prefs.entries = Object.keys(byTitle).map(function (k) { return byTitle[k]; })
      .sort(function (a, b) { return b.id - a.id; });

    if (v2 && typeof v2 === "object") {
      prefs.mode = mapCountry(v2.country);
      prefs.simple = !!v2.simple;
      prefs.theme = THEME_FROM_INDEX[Number(v2.theme)] || "Paper";
      prefs.xp = Math.max(0, Number(v2.xp) || 0);
      var r = streakFromDays(v2.days);
      prefs.day = r.day;
      prefs.streak = r.streak;
    } else {
      prefs.mode = mapCountry(lsGet("cc_country_v1") || "International");
      var th = lsGet("cc_theme_v1");
      prefs.theme = (th === "midnight" || th === "galaxy") ? "Midnight" : "Paper";
      prefs.xp = Math.max(0, Number(stats.xp) || 0);
      var last = Number(stats.lastActiveDay) || 0;
      var st = Math.max(0, Number(stats.streak) || 0);
      prefs.day = last;
      prefs.streak = last && today() - last <= 1 ? st : 0;
    }
    persist();
  }

  function load() {
    var d = lsGet(LSKEY);
    if (d && typeof d === "object") {
      prefs.entries = normalizeEntries(d.entries);
      if (THEMES.indexOf(d.theme) >= 0) prefs.theme = d.theme;
      if (MODES.indexOf(d.mode) >= 0) prefs.mode = d.mode;
      prefs.simple = !!d.simple;
      prefs.xp = Math.max(0, Number(d.xp) || 0);
      prefs.day = Number(d.day) || 0;
      prefs.streak = Math.max(0, Number(d.streak) || 0);
      if (today() - prefs.day > 1) prefs.streak = 0;
    } else {
      migrate();
    }
  }

  // ====================================================================
  // Actions
  // ====================================================================
  function cur() { return prefs.entries.find(function (e) { return e.id === id; }) || null; }

  function report(msg) {
    error = msg;
    render();
  }

  function closeModal() {
    sheet = "";
    if (modalEl.open) modalEl.close();
  }

  function navigate(v, n) {
    view = v;
    id = n || 0;
    error = "";
    easy = prefs.simple;
    level = -1;
    show = false;
    if ("speechSynthesis" in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    if (recog) { try { recog.stop(); } catch (e) {} recog = null; }
    listening = false;
    window.scrollTo(0, 0);
    render();
    maybeFetchSimple();
  }

  function submit(input, subject) {
    var title = String(input == null ? "" : input).trim();
    if (!title) { report("Type a question or choose a topic below to get started."); return; }
    if (busy) return;
    question = title;
    busy = true;
    busyKind = "ask";
    error = "";
    render();
    apiPost("/api/explain", {
      concept: title,
      subject: subject || "General",
      country: COUNTRY_API[prefs.mode] || "Default",
    }).then(function (out) {
      var entry = {
        id: Date.now(),
        title: title,
        subject: subject || "General",
        mode: prefs.mode,
        saved: false,
        steps: String((out && out.step_by_step) || ""),
        analogy: String((out && out.real_world_analogy) || ""),
        visual: String((out && out.visual_cue) || ""),
        simple: "",
        practice: [null, null, null],
      };
      prefs.entries.unshift(entry);
      var day = today();
      prefs.streak = day === prefs.day ? prefs.streak : (day === prefs.day + 1 ? prefs.streak + 1 : 1);
      prefs.day = day;
      prefs.xp += 10;
      question = "";
      busy = false;
      busyKind = "";
      persist();
      navigate("Ask", entry.id);
    }).catch(function (err) {
      busy = false;
      busyKind = "";
      report((err && err.message) || "Could not connect. Please try again.");
    });
  }

  function fetchSimple(e) {
    busy = true;
    busyKind = "easy";
    error = "";
    render();
    apiPost("/api/simpler", {
      concept: e.title,
      subject: e.subject || "General",
      country: COUNTRY_API[e.mode] || "Default",
    }).then(function (out) {
      e.simple = String((out && out.explanation) || "").trim();
      busy = false;
      busyKind = "";
      if (!e.simple) { easy = false; report("Could not connect. Please try again."); return; }
      persist();
      render();
    }).catch(function (err) {
      busy = false;
      busyKind = "";
      easy = false;
      report((err && err.message) || "Could not connect. Please try again.");
    });
  }

  // The redesign's single API call always includes the simple explanation;
  // here it is lazy, so fetch it whenever a lesson is opened in simple mode.
  function maybeFetchSimple() {
    var e = cur();
    if (e && easy && !e.simple && !busy) fetchSimple(e);
  }

  function toggleEasy() {
    var e = cur();
    if (!e || busy) return;
    easy = !easy;
    if (easy && !e.simple) fetchSimple(e);
    else render();
  }

    function startPractice() {
    var e = cur();
    if (!e || busy) return;
    level = 0;
    show = false;
    answer = "";
    render();
    setTimeout(function () {
      var p = document.getElementById("practice");
      if (p) p.scrollIntoView({ behavior: "smooth" });
    }, 50);
    fetchPractice(e);
  }

  function choosePill(i) {
    var e = cur();
    if (!e || busy) return;
    level = i;
    show = false;
    answer = "";
    render();
    fetchPractice(e);
  }

  function fetchPractice(e) {
    if (!e || level < 0 || e.practice[level]) return;
    busy = true;
    busyKind = "practice";
    error = "";
    render();
    apiPost("/api/practice", {
      concept: e.title,
      subject: e.subject || "General",
      country: COUNTRY_API[e.mode] || "Default",
      difficulty: LEVELS[level],
    }).then(function (out) {
      e.practice[level] = [
        String((out && out.problem) || ""),
        String((out && out.answer) || "") + "\n\n" + String((out && out.solution) || ""),
      ];
      busy = false;
      busyKind = "";
      persist();
      render();
    }).catch(function (err) {
      busy = false;
      busyKind = "";
      report((err && err.message) || "Could not connect. Please try again.");
    });
  }

  function dictate() {
    if (listening) {
      if (recog) { try { recog.stop(); } catch (e) {} }
      return;
    }
    var Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) {
      report("Voice input isn\u2019t available in this browser. Try Chrome or type your question.");
      return;
    }
    var rec = new Speech();
    recog = rec;
    rec.onresult = function (event) {
      question = (question + " " + event.results[0][0].transcript).trim().slice(0, 1200);
      var ta = qs(".composer textarea");
      if (ta) ta.value = question;
    };
    rec.onerror = function () { report("Could not hear you. Check microphone access and try again."); };
    rec.onend = function () {
      if (listening) { listening = false; render(); }
    };
    try {
      rec.start();
      listening = true;
      report("");
    } catch (e) {
      report("Microphone unavailable.");
    }
  }

  function sectionOf(btn) {
    var art = btn.closest("article");
    return art ? art.querySelector(".prose") : null;
  }

  function flash(small, msg) {
    if (!small) return;
    small.textContent = msg;
    setTimeout(function () { small.textContent = ""; }, 1800);
  }

  function speakSection(btn) {
    var small = btn.closest(".row") ? btn.closest(".row").querySelector("small") : null;
    if (!("speechSynthesis" in window)) { flash(small, "Speech unavailable"); return; }
    if (window.speechSynthesis.speaking) { window.speechSynthesis.cancel(); return; }
    var p = sectionOf(btn);
    var u = new SpeechSynthesisUtterance((p ? p.textContent : "").replace(/[*$#]/g, ""));
    window.speechSynthesis.speak(u);
  }

  function copySection(btn) {
    var small = btn.closest(".row") ? btn.closest(".row").querySelector("small") : null;
    var p = sectionOf(btn);
    var text = p ? p.textContent : "";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { flash(small, "Copied"); },
        function () { flash(small, "Select text to copy"); }
      );
    } else {
      flash(small, "Select text to copy");
    }
  }

  // ====================================================================
  // Rendering
  // ====================================================================
  var appEl = document.getElementById("app");
  var mainEl = document.getElementById("main");
  var navEl = document.getElementById("nav");
  var statsBtn = document.getElementById("statsBtn");
  var gearBtn = document.getElementById("gearBtn");
  var logoArt = document.getElementById("logoArt");
  var modalEl = document.getElementById("modal");
  var modalBody = document.getElementById("modalBody");

  function curriculumHtml() {
    return '<label class="curriculum">' + icon("globe", 18) + escapeHtml(prefs.mode) +
      icon("chevron", 15) +
      '<select aria-label="Curriculum">' +
      MODES.map(function (m) {
        return '<option value="' + m + '"' + (prefs.mode === m ? " selected" : "") + ">" +
          m + MODE_SUFFIX[m] + "</option>";
      }).join("") +
      "</select></label>";
  }

  function simpleHtml() {
    return '<button type="button" class="simple" role="switch" aria-checked="' + prefs.simple +
      '" data-act="simple"><span></span>Simple mode</button>';
  }

  function spinner(size) {
    return '<span class="spin">' + icon("loader", size) + "</span>";
  }

  function homeHtml() {
    var h = '<section class="hero">' + doodles() +
      "<h1>What are we learning <em>today?<svg viewBox=\"0 0 180 17\" preserveAspectRatio=\"none\" aria-hidden=\"true\"><path d=\"M3 13Q75 -2 177 7Q99 3 36 15\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" fill=\"none\"/></svg></em></h1>" +
      "<p>Ask any STEM question and get it explained in three different ways.</p></section>";

    h += '<div class="composer"><textarea aria-label="Study question" maxlength="1200"' +
      (busy ? " disabled" : "") + ' placeholder="' +
      (listening ? "Listening\u2026" : "What would you like to understand?") + '">' +
      escapeHtml(question) + "</textarea>" +
      '<div class="controls"><div class="options">' + curriculumHtml() + "<i></i>" + simpleHtml() +
      '</div><div class="row">' +
      '<button type="button" class="mic' + (listening ? " on" : "") + '" title="' +
      (listening ? "Stop listening" : "Voice input") + '"' + (busy ? " disabled" : "") +
      ' data-act="mic">' + icon(listening ? "square" : "mic", 21) + "</button>" +
      '<button type="button" class="primary" data-act="ask"' + (busy ? " disabled" : "") + ">" +
      (busy ? spinner(20) : icon("sparkles", 20)) + (busy ? "Thinking\u2026" : "Explain it") +
      "</button></div></div></div>";

    if (error) h += '<p role="alert">' + escapeHtml(error) + "</p>";

    h += '<section class="topics"><div class="spread"><h3>Try a topic</h3>' +
      '<button type="button" data-act="shuffle"' + (busy ? " disabled" : "") + ">" +
      icon("shuffle", 17) + "Shuffle</button></div>" +
      '<div class="cards">' +
      SUBJECTS.map(function (s, i) {
        var t = TITLES[i + 4 * batch];
        return '<button type="button" class="card c' + i + '" data-act="topic" data-i="' + i + '"' +
          (busy ? " disabled" : "") + '><span class="arrow">' + icon("upRight", 18, "none", "currentColor", "lucide arrow") +
          "</span>" + sketch(i) + "<span>" + s + "</span><strong>" + escapeHtml(t) + "</strong></button>";
      }).join("") +
      "</div></section>";
    return h;
  }

  function lessonHtml(e) {
    var h = '<div class="spread">' +
      '<button type="button" data-act="back">' + icon("left", 18) + " " +
      (view === "Ask" ? "New question" : escapeHtml(view)) + "</button>" +
      '<button type="button" data-act="save">' + icon("bookmark", 19, e.saved ? "currentColor" : "none") +
      " " + (e.saved ? "Saved" : "Save") + "</button></div>" +
      "<h2>" + escapeHtml(e.title) + "</h2>" +
      '<p class="sub">' + escapeHtml(e.mode) + " lesson</p>" +
      '<div class="actions">' +
      '<button type="button" class="primary" data-act="easy"' + (busy ? " disabled" : "") + ">" +
      (busyKind === "easy" ? spinner(20) : icon("sparkles", 20)) +
      (busyKind === "easy" ? "Thinking\u2026" : (easy ? "Show full explanation" : "Explain like I\u2019m 10")) +
      "</button>" +
      '<button type="button" class="secondary" data-act="practiceBtn"' + (busy ? " disabled" : "") +
      ">Practice</button></div>";

    var texts = [
      easy && e.simple ? e.simple : e.steps,
      e.analogy,
      e.visual,
    ];
    var heads = [
      [easy ? "Simply put" : "Step by step", "listOrdered"],
      ["Real-world analogy", "bulb"],
      ["Visual cue", "eye"],
    ];
    h += heads.map(function (hd, i) {
      rich.push(texts[i]);
      return "<article><div class=\"spread\"><h3>" + icon(hd[1], 20) + hd[0] +
        '</h3><div class="row">' +
        '<button type="button" title="Read aloud or stop" data-act="tts">' + icon("volume", 19) + "</button>" +
        '<button type="button" title="Copy" data-act="copy">' + icon("copy", 19) + "</button>" +
        "<small></small></div></div>" +
        '<div class="prose" data-rich="' + (rich.length - 1) + '"></div></article>';
    }).join("");

    var practiceBody = '<article id="practice"><h3>Practice problems</h3><div class="actions">' +
      LEVELS.map(function (v, i) {
        return '<button type="button" class="' + (level === i ? "primary" : "secondary") +
          '" data-act="pill" data-i="' + i + '">' + v + "</button>";
      }).join("") + "</div>";
    if (level >= 0) {
      if (error) practiceBody += '<p role="alert">' + escapeHtml(error) + "</p>";
      if (busyKind === "practice") {
        practiceBody += '<div class="prose">Thinking of a good problem\u2026</div>';
      } else if (e.practice[level]) {
        rich.push(e.practice[level][0]);
        practiceBody += '<div class="prose" data-rich="' + (rich.length - 1) + '"></div>' +
          '<textarea aria-label="Your solution" placeholder="Try your answer here\u2026">' +
          escapeHtml(answer) + "</textarea>" +
          '<button type="button" class="link" data-act="reveal">' +
          (show ? "Hide" : "Reveal") + " solution</button>";
        if (show) {
          rich.push(e.practice[level][1]);
          practiceBody += '<div class="prose" data-rich="' + (rich.length - 1) + '"></div>';
        }
      }
    }
    h += practiceBody + "</article>";
    return h;
  }

  function listHtml() {
    var h = '<div class="spread"><h2>' + escapeHtml(view) + "</h2>" +
      (view === "History" && prefs.entries.length > 0
        ? '<button type="button" data-act="clearHist">' + icon("trash", 18) + "Clear history</button>"
        : "") +
      "</div>";
    var list = view === "History" ? prefs.entries : prefs.entries.filter(function (e) { return e.saved; });
    if (list.length === 0) {
      h += '<article class="empty">' + book() +
        "<h3>" + (view === "Saved" ? "No saved lessons yet" : "No questions yet") + "</h3><p>" +
        (view === "Saved" ? "Bookmark a lesson to keep it here." : "Your explanations will appear here.") +
        '</p><button type="button" class="primary" data-act="nav" data-v="Ask">Ask a question</button></article>';
    } else {
      h += list.map(function (e) {
        return '<article class="spread"><button type="button" class="item" data-act="open" data-id="' +
          e.id + '">' + escapeHtml(e.title) + "<small>" +
          new Date(e.id).toLocaleDateString() + " \u00b7 " + escapeHtml(e.mode) +
          '</small></button><button type="button" aria-label="' + (e.saved ? "Unsave" : "Save") +
          '" data-act="save" data-id="' + e.id + '">' +
          icon("bookmark", 20, e.saved ? "currentColor" : "none") + "</button></article>";
      }).join("");
    }
    return h;
  }

  function mainHtml() {
    var e = cur();
    if (e) return lessonHtml(e);
    if (view !== "Ask") return listHtml();
    return homeHtml();
  }

  function dialogHtml() {
    var h = '<div class="spread"><h3>' + escapeHtml(sheet) + "</h3>" +
      '<button type="button" aria-label="Close" data-act="closeDlg">' + icon("x", 20) + "</button></div>";
    if (sheet === "Settings") {
      h += "<h4>Theme</h4><div class=\"actions\">" +
        THEMES.map(function (t) {
          return '<button type="button" class="' + (prefs.theme === t ? "primary" : "secondary") +
            '" data-act="theme" data-t="' + t + '">' + t + "</button>";
        }).join("") + "</div>" +
        "<h4>Curriculum</h4>" + curriculumHtml() +
        "<h4>Explanations</h4>" + simpleHtml() +
        "<p>Simple mode starts lessons with an explanation for a 10-year-old.</p>";
    } else if (sheet === "Your progress") {
      var earned = [prefs.xp >= 10, prefs.xp >= 50, prefs.streak >= 3];
      var names = ["First question", "Five lessons", "Three-day streak"];
      h += book() +
        "<h4>Level " + (1 + Math.floor(prefs.xp / 100)) + " \u00b7 " + prefs.xp + " XP</h4>" +
        '<progress max="100" value="' + (prefs.xp % 100) + '"></progress>' +
        "<p>Earn 10 XP for each question. " + (100 - prefs.xp % 100) + " XP until the next level.</p>" +
        "<h4>" + prefs.streak + " day streak</h4>" +
        "<p>Ask a question each day to keep your streak going.</p>" +
        names.map(function (s, i) {
          return '<h4 class="row">' + icon("award", 20, "none", earned[i] ? "#e8960c" : "#9b97a6") +
            s + " \u00b7 " + (earned[i] ? "Earned" : "Locked") + "</h4>";
        }).join("");
    } else {
      h += "<p>This deletes all unsaved lessons from this browser. Saved lessons and XP will stay.</p>" +
        '<button type="button" class="primary" data-act="clearYes">Clear unsaved lessons</button>';
    }
    return h;
  }

  function renderModal() {
    if (sheet) {
      modalBody.innerHTML = dialogHtml();
      if (!modalEl.open) modalEl.showModal();
    } else if (modalEl.open) {
      modalEl.close();
    }
  }

  function render() {
    appEl.dataset.theme = prefs.theme;
    navEl.innerHTML = VIEWS.map(function (v, i) {
      return '<button type="button" data-act="nav" data-v="' + v + '"' +
        (view === v ? ' class="active"' : "") + (busy ? " disabled" : "") + ">" +
        icon(NAV_ICONS[i], 19) + v + "</button>";
    }).join("");
    statsBtn.innerHTML = icon("flame", 21, "#ff923f", "#f87825") + prefs.streak +
      "<span></span>" + icon("zap", 21, "#ffcb43", "#e9a21b") + prefs.xp + " XP";
    renderModal();
    var refocus = "";
    var ae = document.activeElement;
    if (ae && ae.matches && ae.matches(".composer textarea")) refocus = "composer";
    else if (ae && ae.matches && ae.matches("#practice textarea")) refocus = "practice";
    rich = [];
    mainEl.setAttribute("class", (cur() || view !== "Ask") ? "inside" : "home");
    mainEl.innerHTML = mainHtml();
    qsa("[data-rich]", mainEl).forEach(function (el) {
      renderRich(el, rich[Number(el.dataset.rich)] || "");
    });
    if (refocus) {
      var t = qs(refocus === "composer" ? ".composer textarea" : "#practice textarea");
      if (t) {
        t.focus();
        try {
          var n = t.value.length;
          t.setSelectionRange(n, n);
        } catch (e) {}
      }
    }
  }

  // ====================================================================
  // Events (delegated on document so header buttons work too)
  // ====================================================================
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (!b) return;
    var act = b.dataset.act;
    var entry = cur();
    if (act === "home") navigate("Ask");
    else if (act === "nav") navigate(b.dataset.v);
    else if (act === "progress") { sheet = "Your progress"; render(); }
    else if (act === "settings") { sheet = "Settings"; render(); }
    else if (act === "closeDlg") closeModal();
    else if (act === "theme") { prefs.theme = b.dataset.t; persist(); render(); }
    else if (act === "simple") { prefs.simple = !prefs.simple; persist(); render(); }
    else if (act === "mic") dictate();
    else if (act === "ask") submit(question);
    else if (act === "topic") {
      var i = Number(b.dataset.i);
      submit(TITLES[i + 4 * batch], SUBJECTS[i]);
    }
    else if (act === "shuffle") { batch = 1 - batch; render(); }
    else if (act === "easy") toggleEasy();
    else if (act === "practiceBtn") startPractice();
    else if (act === "pill") choosePill(Number(b.dataset.i));
    else if (act === "reveal") { show = !show; render(); }
    else if (act === "back") navigate(view);
    else if (act === "save") {
      var t = b.dataset.id
        ? prefs.entries.find(function (x) { return x.id === Number(b.dataset.id); })
        : entry;
      if (t) { t.saved = !t.saved; persist(); render(); }
    }
    else if (act === "open") navigate(view, Number(b.dataset.id));
    else if (act === "clearHist") { sheet = "Clear history?"; render(); }
    else if (act === "clearYes") {
      prefs.entries = prefs.entries.filter(function (x) { return x.saved; });
      closeModal();
      persist();
      render();
    }
    else if (act === "tts") speakSection(b);
    else if (act === "copy") copySection(b);
  });

  document.addEventListener("change", function (e) {
    var sel = e.target.closest(".curriculum select");
    if (sel) {
      prefs.mode = sel.value;
      persist();
      render();
    }
  });

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t.matches(".composer textarea")) {
      question = t.value;
      if (error) {
        error = "";
        var a = mainEl.querySelector('p[role="alert"]');
        if (a) a.remove();
      }
    } else if (t.matches("#practice textarea")) {
      answer = t.value;
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing &&
        e.target.matches && e.target.matches(".composer textarea")) {
      e.preventDefault();
      submit(question);
    }
  });

  modalEl.addEventListener("cancel", function () { sheet = ""; });
  modalEl.addEventListener("close", function () { sheet = ""; });
  modalEl.addEventListener("click", function (e) {
    if (e.target === modalEl) modalEl.close();
  });

  // ====================================================================
  // Init
  // ====================================================================
  logoArt.innerHTML = book();
  document.getElementById("logoBtn").dataset.act = "home";
  statsBtn.dataset.act = "progress";
  gearBtn.dataset.act = "settings";
  gearBtn.innerHTML = icon("gear", 22);
  load();
  render();
})();
