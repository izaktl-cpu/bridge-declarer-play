// מצב תרגול: התלמיד משחק דרום  והדומם (צפון). ההגנה (מזרח ומערב) משחקת לפי הפותר (ddsDefenceCard).
// deal: { contract, declarer, hands, hide, lead: "W:JH", needed: 9 }
(function () {
  var BT = window.BridgeTable;
  var NUM = { T: 10, J: 11, Q: 12, K: 13, A: 14 };
  var CH = "23456789TJQKA";
  function toCard(s) { return { rank: NUM[s[0]] || Number(s[0]), suit: s[1] }; }
  function toStr(c) { return CH[c.rank - 2] + c.suit; }
  var MINE = { N: 1, S: 1 };

  // deals: מערך לוחות (או לוח אחד)
  function Practice(root, deals, before, total, name, pageBase, addr) {
    this.name = name || ""; this.pageBase = pageBase; this.addr = addr || "";
    this.root = root; this.deals = Array.isArray(deals) ? deals : [deals];
    this.before = before || 0; this.total = total || this.deals.length;
    this.gen = 0; this.timers = []; this.i = 0;
    // פריסה כמו בדפי התרגול הקודמים: עמודה בצד (החוזה, הוראות לתלמיד), השולחן, ולוח כפתורים
    root.classList.add("practice-root");
    root.innerHTML = '<div class="bno"></div><div class="layout">' +
      '<div class="left-column">' +
      '<div class="student-panel" dir="rtl"><div class="student-panel-title">הוראות לתלמיד</div><div class="student-panel-body pbody" aria-live="polite"></div></div>' +
      '</div><div class="tbl"></div>' +
      '<div class="ctl-column"><div class="side-panel" dir="rtl"></div>' +
      '<div class="controls-panel" dir="rtl"><div class="status"></div>' +
      '<button type="button" class="action" data-a="again">התחל מחדש (אותו לוח)</button>' +
      '<button type="button" class="action" data-a="prev">לוח קודם</button>' +
      '<button type="button" class="action" data-a="next">לוח הבא</button>' +
      '<button type="button" class="action" data-a="stuck">נתקעתי</button>' +
      '<button type="button" class="action" data-a="reveal">הצג את כל הידיים</button>' +
      '<button type="button" class="action" data-a="showexpl" style="display:none;">הצג את ההסבר</button>' +
      '<button type="button" class="action" data-a="swap">החלפת קלפים</button>' +
      '<button type="button" class="action" data-a="copy">העתק את המשחק</button>' +
      '<button type="button" class="action" data-a="edit">עריכת הלוח</button>' +
      '<button type="button" class="action" data-a="editexpl" style="display:none;">עריכת ההסבר</button></div></div></div>';
    var self = this;
    root.querySelector('[data-a="again"]').addEventListener("click", function () { self.start(); });
    root.querySelector('[data-a="prev"]').addEventListener("click", function () { self.load(self.i - 1); });
    root.querySelector('[data-a="next"]').addEventListener("click", function () { if (self.onLessonEnd && self.i >= self.deals.length - 1) { self.clearTimers(); self.onLessonEnd(); } else self.load(self.i + 1); });   // בלוח האחרון בשיעור: מסך סיום (28.11.2026)
    root.querySelector('[data-a="stuck"]').addEventListener("click", function () { self.openStuck(); });
    root.querySelector('[data-a="reveal"]').addEventListener("click", function () { self.toggleAllHands(); });
    root.querySelector('[data-a="showexpl"]').addEventListener("click", function () { self.showExplNow(); });
    root.querySelector('[data-a="swap"]').addEventListener("click", function () { self.toggleSwap(); });
    root.querySelector('[data-a="copy"]').addEventListener("click", function () { self.copyGame(); });
    root.querySelector('[data-a="edit"]').addEventListener("click", function () { if (self.onEdit) self.onEdit(self.deals[self.i], self.i); });
    root.querySelector('[data-a="editexpl"]').addEventListener("click", function () { self.editExplanation(); });
    root.querySelector(".tbl").addEventListener("click", function (e) { self.click(e); });
    // חלונית ההסברים באותו גובה כמו לוח המשחק
    var sp = root.querySelector(".student-panel");
    function syncH() { var tb = root.querySelector(".table"); if (tb && tb.offsetHeight && window.innerWidth > 700) sp.style.height = tb.offsetHeight + "px"; else sp.style.height = ""; }
    this.syncH = syncH;
    if (window.ResizeObserver) { var ro = new ResizeObserver(syncH); ro.observe(root.querySelector(".tbl")); }
    window.addEventListener("resize", syncH);
    if (window.MutationObserver) new MutationObserver(function () { syncH(); }).observe(root.querySelector(".tbl"), { childList: true, subtree: true });
    var origSay = this.say; this.say = function (h) { origSay.call(this, h); syncH(); };
    setTimeout(syncH, 0);
    this.load(0);
  }

  Practice.prototype.load = function (i) {
    if (i < 0 || i >= this.deals.length) return;
    if (this.deals[i].removed) { var step = i >= this.i ? 1 : -1; while (i >= 0 && i < this.deals.length && this.deals[i].removed) i += step; if (i < 0 || i >= this.deals.length) return; }   // לוח שהוסר: מדלגים, המספור נשאר
    this.i = i; this.deal = permuteSuits(this.deals[i]);
    // לוחות מסומנים wrongSide: ה-K תמיד בצד הלא נכון, והעקיפה נכשלת (החוזה נופל). בלי היפוך אקראי
    if (this.deal.wrongSide && !this.deal.fixed && this.deal.finesse && this.deal.lead.split(":")[1][1] !== this.deal.finesse) this.deal = flipDeal(this.deal);
    this.table = new BT.Table(this.root.querySelector(".tbl"), this.deal, "practice");
    this.root.querySelector(".bno").innerHTML = (window.LESSON && window.LESSON.title ? window.LESSON.title + " · " : "") + (this.name ? this.name + " · " : "") + "לוח <bdi>" + (i + 1) + "</bdi> (עמוד <bdi>" + (this.before + i + 1) + "</bdi> מתוך <bdi>" + this.total + "</bdi>)" + (function (d) { var s = d.hands.N + d.hands.E + d.hands.S + d.hands.W, h = 0; for (var q = 0; q < s.length; q++) h = (h * 31 + s.charCodeAt(q)) % 46656; return " · קוד לוח <bdi>" + h.toString(36).toUpperCase() + "</bdi>"; })(this.deal) + (this.addr ? '<span class="t-only"> · כתובת <bdi dir="ltr">' + new URL(this.addr + "&b=" + (i + 1), location.href).href + "</bdi></span>" : "");
    if (this.pageBase != null && window.setPageNo) window.setPageNo(this.pageBase + i + 1);
    this.start();
  };

  // כפתור "הצג את ההסבר": ההסבר של הלוח בחלון, בכל שלב, בלי לשנות את המשחק
  Practice.prototype.showExplNow = function () {
    var old = document.querySelector(".expl-overlay"); if (old) { old.remove(); return; }
    var ov = document.createElement("div"); ov.className = "expl-overlay";
    ov.style.cssText = "position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;";
    var d = document.createElement("div"); d.setAttribute("dir", "rtl");
    d.style.cssText = "background:#fff;color:#1a2a4a;border:4px solid #c9a227;border-radius:14px;font-size:clamp(14px,4vw,22px);line-height:1.6;max-width:min(96vw,760px);max-height:92vh;overflow:auto;padding:14px;";
    d.innerHTML = boardNote(this.deal) + '<div style="text-align:left;margin-top:10px;"><button type="button" style="font-size:20px;padding:8px 18px;border-radius:20px;border:none;background:var(--btn-bg,#c9b8f7);color:var(--btn-ink,#1a1440);cursor:pointer;">סגור</button></div>';
    ov.appendChild(d); document.body.appendChild(ov);
    var close = function () { ov.remove(); };
    d.querySelector("button").addEventListener("click", close);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
  };

  // כפתור "הצג את כל הידיים": ארבע הידיים כפי שחולקו בתחילת הלוח, בכל שלב (גם אחרי שהקלפים שוחקו)
  Practice.prototype.toggleAllHands = function () {
    var old = document.querySelector(".all-hands-overlay"), btn = this.root.querySelector('[data-a="reveal"]');
    if (old) { old.remove(); btn.textContent = "הצג את כל הידיים"; return; }
    // באמצע המשחק: הקלפים של מזרח ומערב נפתחים על השולחן עצמו. כשכל הקלפים כבר שוחקו אין מה להראות על השולחן, ואז חלון עם החלוקה המקורית
    var left = BT.SEATS.reduce(function (n, s) { return n + this.st.hands[s].length; }.bind(this), 0);
    if (left > 0) {
      this.table.reveal = !this.table.reveal; this.table.render();
      btn.textContent = this.table.reveal ? "הסתר את הידיים" : "הצג את כל הידיים"; return;
    }
    var H = this.deal.hands, NM = { N: "צפון", E: "מזרח", S: "דרום", W: "מערב" };
    var box = function (seat) {
      var p = H[seat].split(".");
      return '<div style="padding:4px 8px;"><b>' + NM[seat] + "</b>" + SUIT_ORDER.map(function (s, k) {
        return '<div dir="ltr" style="text-align:right;white-space:nowrap;"><span style="color:' + (s === "H" || s === "D" ? "#c62828" : "#1a2a4a") + '">' + SYM[s] + "</span> " + (p[k] ? p[k].split("").join(" ") : "-") + "</div>";
      }).join("") + "</div>";
    };
    var self = this;
    var ov = document.createElement("div"); ov.className = "all-hands-overlay";
    ov.style.cssText = "position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;";
    var d = document.createElement("div"); d.className = "all-hands"; d.setAttribute("dir", "rtl");
    d.style.cssText = "background:#fff;color:#1a2a4a;border:4px solid #c9a227;border-radius:14px;font-size:clamp(13px,4vw,24px);line-height:1.5;display:grid;grid-template-columns:auto auto auto;justify-content:center;grid-template-rows:auto auto auto;max-width:min(96vw,760px);max-height:92vh;overflow:auto;padding:10px;";
    d.innerHTML = '<div></div><div style="grid-column:2;">' + box("N") + '</div><div></div>' +
      '<div style="grid-column:1;grid-row:2;">' + box("E") + '</div><div></div><div style="grid-column:3;grid-row:2;">' + box("W") + '</div>' +
      '<div></div><div style="grid-column:2;grid-row:3;">' + box("S") + '</div><div style="grid-column:3;grid-row:3;align-self:end;justify-self:end;"><button type="button" style="font-size:20px;padding:8px 18px;border-radius:20px;border:none;background:var(--btn-bg,#c9b8f7);color:var(--btn-ink,#1a1440);cursor:pointer;">סגור</button></div>';
    ov.appendChild(d); document.body.appendChild(ov); btn.textContent = "הסתר את הידיים";
    var close = function () { ov.remove(); btn.textContent = "הצג את כל הידיים"; };
    d.querySelector("button").addEventListener("click", close);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
  };

  // "העתק את המשחק" (25.11.2026): הידיים, החוזה וכל הקלפים לפי הסדר, להדבקה בשיחה עם קלוד
  Practice.prototype.gameText = function () {
    var self = this, d = this.deal, st = this.st, SY = { S: "♠", H: "♥", D: "♦", C: "♣" };
    var card = function (c) { return SY[c[1]] + c[0]; };
    var code = (function () { var q = d.hands.N + d.hands.E + d.hands.S + d.hands.W, h = 0; for (var k = 0; k < q.length; k++) h = (h * 31 + q.charCodeAt(k)) % 46656; return h.toString(36).toUpperCase(); })();
    var HE = { N: "צפון", E: "מזרח", S: "דרום", W: "מערב" }, L = [];
    L.push("לוח " + (this.i + 1) + ", קוד " + code + ", חוזה " + d.contract + ", ההובלה " + card(d.lead.split(":")[1]) + " (" + HE[d.lead.split(":")[0]] + ")");
    ["N", "E", "S", "W"].forEach(function (x) { L.push(HE[x] + " (ספייד.הרט.דיימונד.קלב): " + d.hands[x]); });
    var n = 0;
    st.hist.forEach(function (t) { n++; L.push("לקיחה " + n + ": " + t.order.map(function (x) { return HE[x] + " " + card(t.cards[x]); }).join(", ") + " | זכה " + HE[t.winner]); });
    if (st.order.length && st.order.length < 4) L.push("לקיחה " + (n + 1) + " (באמצע): " + st.order.map(function (x) { return HE[x] + " " + card(st.table[x]); }).join(", "));
    L.push(this.done ? "סוף: צפון-דרום לקחו " + st.won.NS + " לקיחות, החוזה דרש " + d.needed : "המשחק באמצע: צפון-דרום לקחו עד עכשיו " + st.won.NS + " לקיחות");
    return L.join("\n");
  };
  Practice.prototype.copyGame = function () {
    var self = this, text = this.gameText(), ok = function () { self.status("המשחק הועתק. הדבק אותו בשיחה."); };
    var fallback = function () { var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) { self.status("ההעתקה נכשלה"); } document.body.removeChild(ta); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
  };

  // "נתקעתי" (28.11.2026): מייל מוכן למורה, עם הלוח והלקיחות שהתלמיד שיחק. אותה דרך כמו בפרויקט הקודם (Gmail או תוכנת המייל), והטקסט המלא מועתק גם ללוח
  var REPORT_TO = "bridgeil888@gmail.com";
  Practice.prototype.openStuck = function () {
    var self = this, NL = String.fromCharCode(10), old = document.getElementById("stuckModal"); if (old) old.remove();
    var ov = document.createElement("div"); ov.id = "stuckModal";
    ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:9999;";
    ov.innerHTML = '<div dir="rtl" style="background:#eee3fb;color:#1a2a4a;border-radius:12px;padding:16px;width:min(440px,92vw);box-shadow:0 10px 40px rgba(0,0,0,.5);">' +
      '<div style="font-weight:bold;font-size:18px;margin-bottom:4px;">נתקעת? שלח הודעה למורה</div>' +
      '<div style="font-size:14px;margin-bottom:8px;">הלוח והלקיחות ששיחקת יישלחו אוטומטית. אפשר לכתוב מה לא היה ברור.</div>' +
      '<input id="stuckName" dir="auto" placeholder="השם שלך" style="width:100%;box-sizing:border-box;padding:6px;margin-bottom:6px;border-radius:6px;border:1px solid #c9aee8;font-size:15px;">' +
      '<textarea id="stuckNote" dir="auto" rows="3" placeholder="מה לא ברור?" style="width:100%;box-sizing:border-box;padding:6px;border-radius:6px;border:1px solid #c9aee8;font-size:15px;"></textarea>' +
      '<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap;">' +
      '<button type="button" id="stuckGmail" class="action" style="flex:1;min-width:120px;">שלח דרך <bdi>Gmail</bdi></button>' +
      '<button type="button" id="stuckMailto" class="action" style="flex:1;min-width:120px;">תוכנת המייל</button>' +
      '<button type="button" id="stuckCancel" class="action">ביטול</button></div>' +
      '<div id="stuckHint" style="font-size:13px;margin-top:8px;"></div></div>';
    document.body.appendChild(ov);
    var close = function () { ov.remove(); };
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    document.getElementById("stuckCancel").addEventListener("click", close);
    var build = function (limit) {
      var head = "שם: " + (document.getElementById("stuckName").value || "(לא כתב)") + NL + "שיעור: " + document.title + NL + "קישור: " + location.href +
        NL + NL + "מה לא ברור: " + (document.getElementById("stuckNote").value || "(לא כתב)") + NL + NL;
      var game = self.gameText(), body = head + game;
      if (encodeURIComponent(body).length > limit) {
        body = head + game.split(NL).slice(0, 6).join(NL) + NL + "(שאר הלקיחות הועתקו ללוח, אפשר להדביק כאן)";
      }
      return { full: head + game, body: body };
    };
    var subject = "נתקעתי - " + document.title;
    var send = function (route) {
      var r = build(route === "gmail" ? 3500 : 1800);
      if (navigator.clipboard) navigator.clipboard.writeText(r.full).catch(function () {});
      var hint = document.getElementById("stuckHint");
      if (route === "gmail") {
        window.open("https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(REPORT_TO) + "&su=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(r.body), "_blank");
        hint.textContent = "נפתח חלון Gmail. אם הוא לא נפתח, הטקסט הועתק, אפשר להדביק אותו במייל.";
      } else {
        location.href = "mailto:" + REPORT_TO + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(r.body);
        hint.textContent = "אם לא נפתחה תוכנת מייל, הטקסט הועתק, אפשר להדביק אותו במייל.";
      }
    };
    document.getElementById("stuckGmail").addEventListener("click", function () { send("gmail"); });
    document.getElementById("stuckMailto").addEventListener("click", function () { send("mailto"); });
  };
  Practice.prototype.say = function (html) { this.root.querySelector(".pbody").innerHTML = html; };
  Practice.prototype.status = function (t) { this.root.querySelector(".status").textContent = t; };
  Practice.prototype.clearTimers = function () { this.timers.forEach(clearTimeout); this.timers = []; this.gen++; };
  Practice.prototype.later = function (fn, ms) {
    var g = this.gen, self = this;
    this.timers.push(setTimeout(function () { if (g === self.gen) fn.call(self); }, ms));
  };

  Practice.prototype.start = function () {
    this.clearTimers();
    this.st = BT.newState(this.deal);
    window.__practice = this;   // לבדיקה אוטומטית בדפדפן נסתר (blocking-lab/play-test.mjs, 25.11.2026)
    this.table.st = this.st; this.table.playable = {}; this.table.turnSeat = null; this.table.anim = null;
    this.tricks = []; this.cur = { leader: null, plays: [] };
    this.waiting = false; this.done = false;
    var nb = this.root.querySelector('[data-a="next"]'); nb.textContent = "לוח הבא"; nb.style.display = this.i < this.deals.length - 1 ? "" : "none";
    var hasPrev = false; for (var pi = 0; pi < this.i; pi++) if (!this.deals[pi].removed) hasPrev = true;   // לוח שהוסר לא נחשב
    this.root.querySelector('[data-a="prev"]').style.display = hasPrev ? "" : "none";
    var rv = this.root.querySelector('[data-a="reveal"]'); if (rv) rv.textContent = "הצג את כל הידיים"; this.table.reveal = false;
    var se = this.root.querySelector('[data-a="showexpl"]'); if (se) se.style.display = (this.deal.keyTricks != null && this.deal.expl) ? "" : "none";   // שיעורי חסימה: הסבר הלוח מיד, בלי לשחק (27.11.2026)
    this.table.swap = false; this.table.sel = null; var sw = this.root.querySelector('[data-a="swap"]'); if (sw) sw.textContent = "החלפת קלפים";
    var ee = this.root.querySelector('[data-a="editexpl"]'); ee.style.display = ""; ee.textContent = "עריכת ההסבר";
    this.table.render();
    this.planning = true;
    this.status("ההגנה מובילה...");
    this.say("שחק את היד עד הסוף.");
    this.root.querySelector(".side-panel").innerHTML = "";
    var lead = this.deal.lead.split(":");
    this.later(function () { this.doPlay(lead[0], lead[1]); }, 900);
  };

  // ---------- דו-שיח התכנון: הועתק מ-D:\bridge_declarer_play\src\pages\finesse.html ----------
  // שלב 1: כמה לקיחות בטוחות יש לך. שלב 2: מהיכן תיקח את הלקיחות הנוספות. ואז מתחילים לשחק.
  // טעות ראשונה: רמז קצר. טעות שנייה: התשובה (בשלב 2: ספירה סדרה אחר סדרה).
  var SYM = { S: "\u2660", H: "\u2665", D: "\u2666", C: "\u2663" };
  var SUIT_ORDER = ["S", "H", "D", "C"];
  var SUIT_CORRECT_PHRASES = ["נכון.", "בדיוק.", "יפה."];
  var SAFE_TRICKS_CORRECT_VARIANTS = ["תשובה נכונה.", "תשובה מדויקת.", "בדיוק ככה.", "כן, נכון."];
  var SAFE_TRICKS_RETRY_VARIANTS = ["נסה שנית.", "בדוק שוב.", "טעית, ספור שנית."];
  var RANKNUM = { A: 14, K: 13, Q: 12, J: 11, T: 10 };
  function randomVariant(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function suitColor(s) { return s === "H" || s === "D" ? "red" : "black"; }
  function ranksOf(handStr, suit) {
    return BT.parseHand(handStr).filter(function (c) { return c[1] === suit; }).map(function (c) { return RANKNUM[c[0]] || Number(c[0]); });
  }

  // מקביל ל-finesseTypesFor ב-src/shared/finesse-types.part (חמשת סוגי העקיפה מהדף של איציק). מי שמשנה כאן משנה גם שם.
  // dir: "N" = היד המחזיקה במזלג היא צפון (מובילים מדרום), "S" = להפך. בלי dir: שני הכיוונים.
  function finesseTypesFor(nRanks, sRanks, dir) {
    var miss = function (r) { return nRanks.indexOf(r) === -1 && sRanks.indexOf(r) === -1; };
    var has = function (h, r) { return h.indexOf(r) !== -1; };
    var smalls = function (h) { return h.filter(function (r) { return r <= 8; }); };
    var plain = function (h, honours) { return h.every(function (r) { return honours.indexOf(r) !== -1 || r <= 9; }); };
    var found = [];
    [["N", nRanks, sRanks], ["S", sRanks, nRanks]].forEach(function (pair) {
      if (dir && dir !== pair[0]) return;
      var t = pair[1], o = pair[2];
      // סוג 6: A וקלפים קטנים ביד t, ו-QJT9 ביד o (מובילים מ-o), וחסר ה-K
      if (has(t, 14) && plain(t, [14]) && t.length >= 3 && has(o, 12) && has(o, 11) && has(o, 10) && has(o, 9) && miss(13) && plain(o, [12, 11, 10])) found.push(6);
      if (smalls(o).length < 1) return;
      var t4 = has(t, 14) && has(t, 12) && has(t, 10) && miss(13) && miss(11) && plain(t, [14, 12, 10]) && plain(o, []);
      if (t4) found.push(4);
      else if (has(t, 14) && has(t, 12) && miss(13) && plain(t, [14, 12, 11, 10]) && plain(o, [])) found.push(1);
      if (has(o, 14) && plain(o, [14]) && has(t, 12) && miss(13) && t.length >= 3 && plain(t, [12])) found.push(2);
      if (has(t, 13) && has(t, 11) && has(o, 14) && miss(12) && plain(t, [13, 11]) && plain(o, [14])) found.push(3);
      if (has(t, 14) && has(t, 11) && has(t, 10) && miss(13) && miss(12) && plain(t, [14, 11, 10]) && plain(o, [])) found.push(5);
    });
    return found;
  }

  // הסדרה לעקיפה: הארוכה מבין הסדרות עם אחד מחמשת הסוגים (מזלג מנצח סדרה בלי מזלג)
  function isTrumpDeal(deal) { return /^[0-9][SHDC]$/.test(deal.contract || ""); }
  function finesseSuits(deal) {
    if (deal.keyTricks) return Object.keys(deal.keyTricks).map(function (k) { return { suit: k, len: 0, types: [] }; });   // חסימה (block-lab): כל סדרה שעלולה להיחסם נכונה, א1 ♦ וגם ♥
    if (deal.key) {   // לוח הגבהה או פיתוח: הסדרה נקבעה בלוח
      var kn = ranksOf(deal.hands.N, deal.key), ks = ranksOf(deal.hands.S, deal.key);
      return [{ suit: deal.key, len: kn.length + ks.length, types: [] }];
    }
    if (isTrumpDeal(deal) && deal.finesse) {
      var fn = ranksOf(deal.hands.N, deal.finesse), fs2 = ranksOf(deal.hands.S, deal.finesse);
      return [{ suit: deal.finesse, len: fn.length + fs2.length, types: finesseTypesFor(fn, fs2) }];
    }
    var rows = [];
    SUIT_ORDER.forEach(function (s) {
      var n = ranksOf(deal.hands.N, s), so = ranksOf(deal.hands.S, s), types = finesseTypesFor(n, so);
      if (types.length) rows.push({ suit: s, len: n.length + so.length, types: types });
    });
    var withFork = rows.filter(function (r) { return r.types.some(function (t) { return t !== 2; }); });
    var pool = withFork.length ? withFork : rows;
    var max = Math.max.apply(null, [0].concat(pool.map(function (r) { return r.len; })));
    return pool.filter(function (r) { return r.len === max; });
  }

  function finesseForkNote(deal, suit) {
    var types = finesseTypesFor(ranksOf(deal.hands.N, suit), ranksOf(deal.hands.S, suit));
    var NOTE = {
      1: "מזלג <bdi>A-Q</bdi>, וחסר ה-<bdi>K</bdi>. מובילים לכיוון המזלג.",
      2: "ה-<bdi>A</bdi> ביד אחת וה-<bdi>Q</bdi> ביד השנייה, וחסר ה-<bdi>K</bdi>. מובילים לכיוון ה-<bdi>Q</bdi>.",
      3: "מזלג <bdi>K-J</bdi> ומולו ה-<bdi>A</bdi>, וחסר ה-<bdi>Q</bdi>. מובילים לכיוון המזלג.",
      4: "מזלג <bdi>A-Q-T</bdi>, וחסרים ה-<bdi>K</bdi> וה-<bdi>J</bdi>. מובילים לכיוון המזלג.",
      5: "מזלג <bdi>A-J-T</bdi>, וחסרים ה-<bdi>K</bdi> וה-<bdi>Q</bdi>. מובילים לכיוון המזלג.",
      6: "ה-<bdi>A</bdi> ביד אחת ו-<bdi>Q-J-T-9</bdi> ביד השנייה, וחסר ה-<bdi>K</bdi>. מובילים מהיד עם <bdi>Q-J-T-9</bdi>, ואם היריב משחק את ה-<bdi>K</bdi>, לוקחים אותו ב-<bdi>A</bdi>."
    };
    return types.length ? NOTE[types[0]] : "";
  }

  var HON = { 14: "A", 13: "K", 12: "Q", 11: "J", 10: "T" };
  function honorLists(deal, suit) {
    var mine = ranksOf(deal.hands.N, suit).concat(ranksOf(deal.hands.S, suit)), held = [], missing = [];
    [14, 13, 12, 11, 10].forEach(function (r) { (mine.indexOf(r) >= 0 ? held : missing).push(HON[r]); });
    var run = []; ["A", "K", "Q"].some(function (c) { if (held.indexOf(c) < 0) return true; run.push(c); return false; });
    return { held: held, missing: missing, len: mine.length, run: run };
  }
  // חסימה (שיעור 4, נכתב 12.11.2026, ממתין לאישור איציק): היד הקצרה והיד הארוכה בסדרה
  var SEAT_HE2 = { N: "בדומם", S: "ביד" };
  function shortLong(deal, suit) {
    var n = ranksOf(deal.hands.N, suit), s = ranksOf(deal.hands.S, suit);
    var shortSeat = n.length < s.length ? "N" : n.length > s.length ? "S" : (Math.max.apply(null, n) > Math.max.apply(null, s) ? "N" : "S");
    var longSeat = shortSeat === "N" ? "S" : "N";
    var nm = function (arr) { return arr.slice().sort(function (x, y) { return y - x; }).map(function (r) { return HON[r] || String(r); }).join(" "); };
    return { shortSeat: shortSeat, longSeat: longSeat, shortCards: nm(shortSeat === "N" ? n : s), longCards: nm(longSeat === "N" ? n : s), longLen: (longSeat === "N" ? n : s).length };
  }
  function unblockReason(deal, suit) {
    var x = shortLong(deal, suit), sym = "<bdi>" + SYM[suit] + "</bdi>";
    var base = "בסדרת " + sym + " יש לנו <bdi>" + x.longCards + "</bdi> " + SEAT_HE2[x.longSeat] + " ו-<bdi>" + x.shortCards + "</bdi> " + SEAT_HE2[x.shortSeat] + ". ";
    if (deal.topic === "unblock-overtake")
      return base + "ביד הקצרה רק קלפים גבוהים. כדי שהסדרה לא תיחסם, עולים מעל הקלף של היד הקצרה עם קלף גבוה מהיד הארוכה, וממשיכים מהיד הארוכה.";
    if (deal.topic === "unblock-missing-ace")
      return base + "חסר לנו ה-<bdi>A</bdi>, ונותנים אותו. כדי שהסדרה לא תיחסם, משחקים קודם את הקלפים הגבוהים מהיד הקצרה.";
    return base + "כדי שהסדרה לא תיחסם, משחקים קודם את הקלפים הגבוהים מהיד הקצרה, ומסיימים ביד הארוכה.";
  }

  function topicReason(deal, suit) {
    var h = honorLists(deal, suit), sym = "<bdi>" + SYM[suit] + "</bdi>", top = h.missing.filter(function (x) { return x === "A" || x === "K" || x === "Q"; });
    var miss = top.length ? top.join("-") : "";
    var missHe = top.length > 1 ? "חסרים לנו ה-<bdi>" + top.join("</bdi> וה-<bdi>") + "</bdi>" : "חסר לנו ה-<bdi>" + miss + "</bdi>";
    if (deal.topic === "establish")
      return "בסדרת " + sym + " יש לנו <bdi>" + h.len + "</bdi> קלפים" + (h.run.length ? ", ובהם " + h.run.map(function (x, k) { return (k && k === h.run.length - 1 ? "וה-" : "ה-") + "<bdi>" + x + "</bdi>"; }).join(", ").replace(/, וה-/, " וה-") : "") + "." +
        (miss ? "<br>" + missHe + "." : "") + "<br>אחרי שליריבים ייגמרו הקלפים בסדרה, הקלפים הנמוכים שלנו יהפכו ללקיחות.";
    if (deal.topic === "develop" && window.DEVELOP_TEXTS) {   // נוסח איציק 20.11.2026
      var g = deal.give || top.length, mm = top.slice(0, g), lN = ranksOf(deal.hands.N, suit).length, lS = ranksOf(deal.hands.S, suit).length;
      var cn = Math.max(lN, lS) - g, pv = { "סדרה": sym, "חסר": "<bdi>" + mm[0] + "</bdi>", "חסר_א": "<bdi>" + mm[0] + "</bdi>", "חסר_ב": "<bdi>" + (mm[1] || "") + "</bdi>",
        "אפשר_מילים": cn === 1 ? "לקיחה אחת" : "<bdi>" + cn + "</bdi> לקיחות", "איפה": lN >= lS ? "בדומם" : "ביד" };
      return [devFill(g === 1 ? "planMissOne" : "planMissTwo", pv), devFill("planEarly", pv), devFill(g === 1 ? "planOne" : "planTwo", pv)].join("<br>");
    }
    if (/^unblock/.test(deal.topic)) return unblockReason(deal, suit);
    if (deal.topic === "holdup")   // עיכוב (שיעור 6): הסדרה שמפתחים. נכתב 19.11.2026, ממתין לאישור איציק
      return "בסדרת " + sym + " יש לנו <bdi>" + h.len + "</bdi> קלפים" + (miss ? (miss.length > 1 ? ", וחסרים לנו ה-<bdi>" + miss.split("-").join("</bdi> וה-<bdi>") + "</bdi>" : ", וחסר לנו ה-<bdi>" + miss + "</bdi>") : "") +
        ". ממנה יבואו הלקיחות החסרות. נשחק בה, ניתן להגנה את הלקיחות שמגיעות לה, והקלפים שנשארים יהפכו ללקיחות.";
    if (deal.topic === "develop-finesse" && window.DEVELOP_TEXTS) {   // 20.11.2026
      var fq = finInfo(deal, suit), fv = { "סדרה": sym, "מ_קצרה": fq.from, "אל_ארוכה": fq.to, "אפשר_מילים": fq.can === 1 ? "לקיחה אחת" : "<bdi>" + fq.can + "</bdi> לקיחות", "איפה": fq.where };
      return [devFill("planFinMiss", fv), devFill("planFinEarly", fv), devFill("planFinWin", fv)].join("<br>");
    }
    if (deal.topic === "develop-finesse")
      return "בסדרת " + sym + " " + missHe + ", ולא ידוע אצל מי. מובילים קלף קטן מהיד החלשה לכיוון הקלפים הגבוהים, ומתחילים מוקדם.";
    return "בסדרת " + sym + (top.length > 1 ? " חסרים לנו ה-<bdi>" + top.join("</bdi> וה-<bdi>") + "</bdi>" : " חסר לנו ה-<bdi>" + miss + "</bdi>") +
      ". מתחילים לשחק בה מוקדם, נותנים ליריבים " + cntHe(deal.give || top.length) + ", והקלפים שנשארים בסדרה הופכים ללקיחות.";
  }

  function suitReason(deal, suit) {
    if (window.LESSON && window.LESSON.suitReason) {   // שיעור עם נוסח משלו לשלב 2 (block-lab, 24.11.2026)
      var x = shortLong(deal, suit), ten = function (t) { return t; };
      return "בסדרת <bdi>" + SYM[suit] + "</bdi> יש לנו <bdi>" + ten(x.longCards) + "</bdi> " + SEAT_HE2[x.longSeat] + " ו-<bdi>" + ten(x.shortCards) + "</bdi> " + SEAT_HE2[x.shortSeat] + ". " + window.LESSON.suitReason;
    }
    if (deal.topic) return topicReason(deal, suit);
    var held = [], missing = [], NAME = { 14: "A", 13: "K", 12: "Q", 11: "J", 10: "T" };
    var mine = ranksOf(deal.hands.N, suit).concat(ranksOf(deal.hands.S, suit));
    [14, 13, 12, 11, 10].forEach(function (r) { (mine.indexOf(r) >= 0 ? held : missing).push(NAME[r]); });
    var heldText = held.length ? "ביד הכרוז וביד הדומם יש <bdi>" + held.join("-") + "</bdi>" : "ביד הכרוז וביד הדומם אין קלפים גבוהים";
    var missingText = missing.length ? "וביד היריבים יש <bdi>" + missing.join("-") + "</bdi>" : "וכל הקלפים הגבוהים אצלנו";
    return "בסדרת <bdi>" + SYM[suit] + "</bdi> " + heldText + ", " + missingText + ". משם צריכות לבוא הלקיחות שחסרות לחוזה. " + finesseForkNote(deal, suit);
  }

  // לקיחה בטוחה: קלף שאפשר לקחת בלי להעביר את היד ליריב. סופרים כל סדרה מה-A כלפי מטה, כל עוד הקלפים אצלנו
  function safeBySuit(deal) {
    var out = {};
    SUIT_ORDER.forEach(function (s) {
      var have = ranksOf(deal.hands.N, s).concat(ranksOf(deal.hands.S, s)), n = 0;
      for (var r = 14; r >= 2; r--) { if (have.indexOf(r) < 0) break; n++; }
      // אי אפשר לקחת בסדרה יותר לקיחות ממספר הקלפים ביד הארוכה (13.11.2026: A-K-J מול Q-5-2 הם 3 לקיחות ולא 4)
      out[s] = Math.min(n, Math.max(ranksOf(deal.hands.N, s).length, ranksOf(deal.hands.S, s).length));
    });
    return out;
  }

  var BTN = 'style="padding:8px 16px; font-size:23px;"';

  Practice.prototype.renderBrief = function () {
    var d = this.deal, lead = d.lead.split(":"), c = lead[1];
    this.root.querySelector(".side-panel").innerHTML =
      "<div><b>החוזה:</b> <bdi>" + d.contract.replace(/^([0-9])([SHDC])$/, function (m, n, x) { return ({S:"♠",H:"♥",D:"♦",C:"♣"})[x] + n; }) + "</bdi></div>" +
      "<div><b>המכריז:</b> " + BT.SEAT_NAME[d.declarer] + "</div>" +
      "<div><b>הדומם:</b> " + BT.SEAT_NAME[BT.nextSeat(BT.nextSeat(d.declarer))] + "</div>" +
      "<div><b>ההובלה:</b> <bdi>" + SYM[c[1]] + BT.rankText(c) + "</bdi> (" + BT.SEAT_NAME[lead[0]] + ")</div>";
  };

  Practice.prototype.renderSuitQuestion = function (keepAbove) {
    var self = this, body = this.root.querySelector(".pbody"), deal = this.deal;
    var above = keepAbove ? '<div style="margin-bottom:10px;">' + body.innerHTML + "</div>" : "";
    body.innerHTML = above + '<div class="student-panel-summary">שלב <bdi>' + 2 + '</bdi></div><div>' + (window.LESSON && window.LESSON.suitQuestion ? window.LESSON.suitQuestion : (isTrumpDeal(deal) ? "יש לך יותר מפסידים ממה שהחוזה מרשה." : "הלקיחות הבטוחות לא מספיקות לחוזה.") + "<br>מאיזו סדרה יבואו הלקיחות שחסרות? לחץ על הסדרה.") + '</div>' +
      '<div class="suit-choices" dir="rtl">' +
      SUIT_ORDER.map(function (s) { return '<button type="button" class="action suit-choice" data-suit="' + s + '" style="padding:6px 0; font-size:30px; margin:0;">' + SYM[s] + "</button>"; }).join("") +
      '</div><div class="fb1" style="margin-top:6px;"></div>';
    var wrong = 0, accepted = finesseSuits(deal).map(function (r) { return r.suit; });
    var fb = body.querySelector(".fb1");
    var finish = function (html) {
      fb.innerHTML = html;
      Array.prototype.forEach.call(body.querySelectorAll(".suit-choice"), function (b) { b.disabled = true; });
      if (deal.topic === "establish") { self.renderOppCount(); return; }   // בהגבהה סופרים קודם כמה קלפים יש ליריבים בסדרה
      if (deal.topic === "holdup") { self.renderHoldupQuestion(); return; }   // בעיכוב שואלים כמה פעמים מחזיקים
      self.planning = false; self.next();   // בלי כפתור: מתחילים לשחק מיד, וההסבר נשאר בפאנל
    };
    Array.prototype.forEach.call(body.querySelectorAll(".suit-choice"), function (btn) {
      btn.addEventListener("click", function () {
        var s = btn.getAttribute("data-suit");
        if (accepted.indexOf(s) >= 0) { finish(randomVariant(SUIT_CORRECT_PHRASES) + '<div style="margin-top:6px;">' + suitReason(deal, s) + "</div>"); return; }
        wrong++;
        if (wrong === 1) { fb.innerHTML = "חשוב שנית."; return; }
        finish("הסדרה היא <bdi>" + SYM[accepted[0]] + '</bdi>.<div style="margin-top:6px;">' + suitReason(deal, accepted[0]) + "</div>");
      });
    });
  };

  // עיכוב (שיעור 6): חוק ה-7. כמה פעמים מחזיקים את ה-A בסדרת ההובלה = 7 פחות מספר הקלפים שלנו בסדרה
  function holdupInfo(deal) {
    var L = deal.lead.split(":")[1].charAt(1);
    var ours = ranksOf(deal.hands.N, L).length + ranksOf(deal.hands.S, L).length;
    return { L: L, sym: "<bdi>" + SYM[L] + "</bdi>", ours: ours, rule: Math.max(0, 7 - ours) };
  }
  function timesHe(n) { return n === 0 ? "אף פעם" : n === 1 ? "פעם אחת" : n === 2 ? "פעמיים" : "<bdi>" + n + "</bdi> פעמים"; }

  Practice.prototype.renderHoldupQuestion = function () {
    var self = this, body = this.root.querySelector(".pbody"), deal = this.deal, info = holdupInfo(deal);
    var above = '<div style="margin-bottom:10px;">' + body.innerHTML + "</div>";
    body.innerHTML = above + '<div class="student-panel-summary">שלב <bdi>' + 3 + '</bdi></div>' +
      "<div>לפי חוק ה-<bdi>7</bdi> מחליטים כמה פעמים לעכב את ה-<bdi>A</bdi>.<br>כמה פעמים תחזיק את ה-<bdi>A</bdi> בסדרת ההובלה " + info.sym + "?</div>" +
      '<div style="margin-top:8px; display:flex; gap:6px; align-items:center;" dir="rtl">' +
      '<input type="number" class="hold-input" min="0" max="4" style="width:90px; padding:6px; border-radius:6px; border:1px solid var(--panel-border); font-size:26px;" />' +
      '<button type="button" class="action hold-submit" ' + BTN + ">בדוק</button></div>" +
      '<div class="fb4" style="margin-top:6px;"></div>';
    var attempts = 0, fb = body.querySelector(".fb4"), submit = body.querySelector(".hold-submit");
    var why = "בסדרת " + info.sym + " יש לנו <bdi>" + info.ours + "</bdi> קלפים בשתי הידיים.<br>לפי חוק ה-<bdi>7</bdi> מחסירים מ-<bdi>7</bdi> את מספר הקלפים שלנו בסדרה. זה מספר הפעמים שמחזיקים את ה-<bdi>A</bdi>.<br>ההפרש בין <bdi>7</bdi> ל-<bdi>" + info.ours + "</bdi> הוא <bdi>" + info.rule + "</bdi>, " + (info.rule === 0 ? "ולכן לא מחזיקים, ולוקחים מיד." : "ולכן מחזיקים " + timesHe(info.rule) + " ולוקחים בסיבוב הבא.");
    var go = function (html) {
      fb.innerHTML = html; submit.disabled = true;
      self.later(function () { self.planning = false; self.next(); }, 1800);
    };
    submit.addEventListener("click", function () {
      var val = parseInt(body.querySelector(".hold-input").value, 10);
      if (!isFinite(val)) return;
      if (val === info.rule) { go(randomVariant(SAFE_TRICKS_CORRECT_VARIANTS) + '<div style="margin-top:6px;">' + why + "</div>"); return; }
      attempts++;
      if (attempts === 1) { fb.innerHTML = "נסה שנית.<br>ספור את הקלפים שלנו בסדרת ההובלה, והחסר אותם מ-<bdi>7</bdi>."; return; }
      go("זו לא התשובה.<div style=\"margin-top:6px;\">" + why + "</div>");
    });
  };

  // הסבר אחרי לוח עיכוב: כמה פעמים החזקנו, מה הכלל קובע, ומה קרה בסדרת ההובלה
  function explainHoldup(deal, st) {
    var info = holdupInfo(deal), L = info.L, sym = info.sym;
    var inL = st.hist.filter(function (t) { return t.led === L; });
    var ducks = 0, took = false;
    for (var i = 0; i < inL.length; i++) { if (inL[i].winner === "N" || inL[i].winner === "S") { took = true; break; } ducks++; }
    var ewL = inL.filter(function (t) { return t.winner === "E" || t.winner === "W"; }).length;
    var eLen = ranksOf(deal.hands.E, L).length;
    var out = [];
    out.push("בסדרת ההובלה " + sym + " יש לנו <bdi>" + info.ours + "</bdi> קלפים. לפי חוק ה-<bdi>7</bdi> " + (info.rule === 0 ? "לא מחזיקים את ה-<bdi>A</bdi>, ולוקחים מיד." : "מחזיקים את ה-<bdi>A</bdi> " + timesHe(info.rule) + "."));
    if (!took) out.push("לא לקחנו את ה-<bdi>A</bdi> בסדרה " + sym + ".");
    else if (ducks === 0) out.push("לקחנו את ה-<bdi>A</bdi> בלקיחה הראשונה בסדרה " + sym + ".");
    else out.push("החזקנו את ה-<bdi>A</bdi> " + timesHe(ducks) + " ולקחנו בסיבוב ה" + (ducks + 1 === 2 ? "שני" : ducks + 1 === 3 ? "שלישי" : "<bdi>" + (ducks + 1) + "</bdi>") + ".");
    if (took && ducks === info.rule && eLen === info.rule + 1)
      out.push("אחרי <bdi>" + (info.rule + 1) + "</bdi> סיבובים נגמרו למזרח הקלפים בסדרה " + sym + ". כשמזרח לוקח לקיחה, אין לו קלף להחזיר למערב.");
    else if (took && ducks < info.rule && eLen - ducks - 1 > 0)
      out.push("לקחנו מוקדם מדי, ולמזרח נשאר" + (eLen - ducks - 1 === 1 ? " קלף אחד" : "ו <bdi>" + (eLen - ducks - 1) + "</bdi> קלפים") + " בסדרה " + sym + ". כשמזרח לוקח לקיחה, הוא יכול להחזיר את הסדרה הזו למערב.");
    else if (took && ducks > info.rule) out.push("החזקנו יותר פעמים ממה שהכלל קובע.");
    var n = st.won.NS, need = deal.needed;
    var res = n >= need ? "סיימנו עם <bdi>" + n + "</bdi> לקיחות, והחוזה בוצע."
      : "היינו צריכים <bdi>" + need + "</bdi> לקיחות ולקחנו רק <bdi>" + n + "</bdi>.<br>בסדרה " + sym + " ההגנה לקחה " + cntHe(ewL) + ".<br>הקו הנכון " + (info.rule === 0 ? "הוא לקחת את ה-<bdi>A</bdi> מיד." : "הוא להחזיק את ה-<bdi>A</bdi> " + timesHe(info.rule) + ", ולקחת אותו בסיבוב הבא.");
    return '<div style="margin-top:10px;"><b>הסבר</b><br>' + out.join("<br>") + "<br>" + res + "</div>";
  }

  // הגבהה: שלב 3, כמה קלפים יש ליריבים בסדרה (13 פחות מה שיש לנו). נשארת מתחת לשאלות הקודמות
  Practice.prototype.renderOppCount = function () {
    var self = this, body = this.root.querySelector(".pbody"), deal = this.deal;
    var ours = ranksOf(deal.hands.N, deal.key).length + ranksOf(deal.hands.S, deal.key).length, answer = 13 - ours;
    var above = '<div style="margin-bottom:10px;">' + body.innerHTML + "</div>";
    body.innerHTML = above + '<div class="student-panel-summary">שלב <bdi>' + 3 + '</bdi></div>' +
      "<div>ספור כמה קלפים יש לנו בסדרת <bdi>" + SYM[deal.key] + "</bdi>.<br>כמה קלפים יש ליריבים בסדרה הזו?</div>" +
      '<div style="margin-top:8px; display:flex; gap:6px; align-items:center;" dir="rtl">' +
      '<input type="number" class="opp-input" min="0" max="13" style="width:90px; padding:6px; border-radius:6px; border:1px solid var(--panel-border); font-size:26px;" />' +
      '<button type="button" class="action opp-submit" ' + BTN + ">בדוק</button></div>" +
      '<div class="fb3" style="margin-top:6px;"></div>';
    var attempts = 0, fb = body.querySelector(".fb3"), submit = body.querySelector(".opp-submit");
    var go = function (html) {
      fb.innerHTML = html; submit.disabled = true;
      self.later(function () { self.planning = false; self.next(); }, 1600);
    };
    var why = "בכל סדרה יש <bdi>13</bdi> קלפים.<br>לנו יש בסדרה <bdi>" + ours + "</bdi> קלפים, ולכן ליריבים יש <bdi>" + answer + "</bdi>.<br>בכל סיבוב בסדרה כל יריב משחק קלף אחד.<br>ספור אחרי כל סיבוב כמה קלפים נשארו להם.";
    submit.addEventListener("click", function () {
      var val = parseInt(body.querySelector(".opp-input").value, 10);
      if (!isFinite(val)) return;
      if (val === answer) { go(randomVariant(SAFE_TRICKS_CORRECT_VARIANTS) + '<div style="margin-top:6px;">' + why + "</div>"); return; }
      attempts++;
      if (attempts === 1) { fb.textContent = randomVariant(SAFE_TRICKS_RETRY_VARIANTS); return; }
      go("טעית שוב.<div style=\"margin-top:6px;\">" + why + "</div>");
    });
  };

  Practice.prototype.renderSafeTricks = function () {
    var self = this, body = this.root.querySelector(".pbody"), deal = this.deal;
    var by = safeBySuit(deal), answer = 0;
    SUIT_ORDER.forEach(function (s) { answer += by[s]; });
    body.innerHTML = '<div class="student-panel-summary">שלב <bdi>1</bdi></div>' +
      "<div>לפני שמתחילים לשחק, סופרים את הלקיחות הבטוחות.<br>כמה לקיחות בטוחות יש לך ביד ובדומם יחד?</div>" +
      '<div style="margin-top:8px; display:flex; gap:6px; align-items:center;" dir="rtl">' +
      '<input type="number" class="safe-input" min="0" max="13" style="width:90px; padding:6px; border-radius:6px; border:1px solid var(--panel-border); font-size:26px;" />' +
      '<button type="button" class="action safe-submit" ' + BTN + ">בדוק</button></div>" +
      '<div class="fb2" style="margin-top:6px;"></div>';
    var attempts = 0, fb = body.querySelector(".fb2"), submit = body.querySelector(".safe-submit");
    submit.addEventListener("click", function () {
      var val = parseInt(body.querySelector(".safe-input").value, 10);
      if (!isFinite(val)) return;
      if (val === answer) {
        fb.innerHTML = randomVariant(SAFE_TRICKS_CORRECT_VARIANTS);
        submit.disabled = true;
        self.later(function () { self.renderSuitQuestion(); }, 900);   // בלי כפתור "המשך"
        return;
      }
      attempts++;
      if (attempts === 1) { fb.textContent = randomVariant(SAFE_TRICKS_RETRY_VARIANTS); return; }
      var rows = SUIT_ORDER.filter(function (s) { return by[s] > 0; }).map(function (s) {
        return '<div dir="rtl">ב<span class="suit-icon ' + suitColor(s) + '">' + SYM[s] + "</span> " + (by[s] === 1 ? "לקיחה בטוחה אחת" : "<bdi>" + by[s] + "</bdi> לקיחות בטוחות") + "</div>";
      }).join("");
      var expr = SUIT_ORDER.filter(function (s) { return by[s] > 0; }).map(function (s) { return by[s]; }).join(" + ");
      fb.innerHTML = "<div>טעית שוב. נספור יחד, סדרה אחרי סדרה.</div>" +
        '<div style="margin-top:6px;">' + rows + "</div>" +
        '<div style="margin-top:6px;">בסך הכול <bdi>' + answer + "</bdi> לקיחות בטוחות.</div>";
      submit.disabled = true;
      self.renderSuitQuestion(true);   // הספירה נשארת למעלה, והשאלה הבאה מתחתיה
    });
  };

  // מפסידים בחוזה שליט (איציק, 20.11.2026): סופרים ביד שיש בה יותר שליטים, היד הדומיננטית, ומתייחסים ליד השנייה.
  // בכל סדרה בודקים את שלושת הסיבובים הראשונים (לכל היותר כאורך הסדרה ביד הדומיננטית): ה-A, ה-K וה-Q. קלף שחסר לנו הוא מפסיד.
  // קלף גבוה שלנו, בכל אחת מהידיים, מכסה מפסיד רק אם כל הקלפים שמעליו אצלנו.
  // לכן K7 מול T2 הם 2 מפסידים (איציק: ה-A יכול לשבת אחרי ה-K), ו-Q764 מול 95 הם 3 (איציק).
  function losersBySuit(deal) {
    var tr = deal.contract[1], nT = ranksOf(deal.hands.N, tr).length, sT = ranksOf(deal.hands.S, tr).length;
    var dom = nT > sT ? "N" : "S", out = { dom: dom };
    SUIT_ORDER.forEach(function (s) {
      var len = ranksOf(deal.hands[dom], s).length, k = Math.min(len, 3);
      var nR = ranksOf(deal.hands.N, s), sR = ranksOf(deal.hands.S, s), lost = 0, top = true;
      for (var p = 0; p < k; p++) {
        var r = 14 - p, holder = nR.indexOf(r) >= 0 ? nR : sR.indexOf(r) >= 0 ? sR : null;
        if (!holder || !top) lost++;   // איציק 20.11: קלף גבוה הוא לקיחה רק כשכל הקלפים שמעליו אצלנו (Q764 מול 95 בלי A ו-K הם 3 מפסידים)
        if (!holder) top = false;
      }
      out[s] = lost;
    });
    return out;
  }

  Practice.prototype.renderLosers = function () {
    var self = this, body = this.root.querySelector(".pbody"), deal = this.deal;
    var by = losersBySuit(deal), answer = 0, domHe = by.dom === "N" ? "בדומם" : "ביד שלך";
    SUIT_ORDER.forEach(function (s) { answer += by[s]; });
    body.innerHTML = '<div class="student-panel-summary">שלב <bdi>1</bdi></div>' +
      "<div>בחוזה בשליט סופרים את המפסידים ביד שיש בה יותר שליטים.<br>כמה מפסידים יש לך?</div>" +
      '<div style="margin-top:8px; display:flex; gap:6px; align-items:center;" dir="rtl">' +
      '<input type="number" class="safe-input" min="0" max="13" style="width:90px; padding:6px; border-radius:6px; border:1px solid var(--panel-border); font-size:26px;" />' +
      '<button type="button" class="action safe-submit" ' + BTN + ">בדוק</button></div>" +
      '<div class="fb2" style="margin-top:6px;"></div>';
    var attempts = 0, fb = body.querySelector(".fb2"), submit = body.querySelector(".safe-submit");
    submit.addEventListener("click", function () {
      var val = parseInt(body.querySelector(".safe-input").value, 10);
      if (!isFinite(val)) return;
      if (val === answer) {
        fb.innerHTML = randomVariant(SAFE_TRICKS_CORRECT_VARIANTS);
        submit.disabled = true;
        self.later(function () { self.renderSuitQuestion(); }, 900);
        return;
      }
      attempts++;
      if (attempts === 1) { fb.innerHTML = "נסה שנית.<br>סופרים ביד שיש בה יותר שליטים, ומתייחסים לקלפים הגבוהים ביד השנייה."; return; }
      var rows = SUIT_ORDER.filter(function (s) { return ranksOf(deal.hands[by.dom], s).length; }).map(function (s) {
        return '<div dir="rtl">ב<span class="suit-icon ' + suitColor(s) + '">' + SYM[s] + "</span> " + (by[s] === 0 ? "אין מפסידים" : by[s] === 1 ? "מפסיד אחד" : "<bdi>" + by[s] + "</bdi> מפסידים") + "</div>";
      }).join("");
      fb.innerHTML = "<div>טעית שוב. נספור יחד " + domHe + ", כי שם יש יותר שליטים.</div>" +
        '<div style="margin-top:6px;">' + rows + "</div>" +
        '<div style="margin-top:6px;">בסך הכול <bdi>' + answer + "</bdi> מפסידים.</div>";
      submit.disabled = true;
      self.renderSuitQuestion(true);
    });
  };

  Practice.prototype.renderStartPlaying = function () {
    var self = this, body = this.root.querySelector(".pbody");
    body.innerHTML = '<div class="student-panel-summary">שלב <bdi>3</bdi></div>' +
      "<div>חשוב מאיזו סדרה יבואו הלקיחות שחסרות.<br>אל תמהר לקחת את הלקיחות הבטוחות. קודם פתור את הבעיה, ורק אחר כך קח את השאר.</div>" +
      '<div style="margin-top:6px;">לעקיפה יש סיכוי של <bdi>50</bdi> אחוז להצליח. בלי עקיפה הסיכוי הוא אפס.</div>' +
      '<div style="margin-top:8px; text-align:center;"><button type="button" class="action" data-go="1" ' + BTN + ">התחל לשחק, בהצלחה</button></div>";
    body.querySelector("[data-go]").addEventListener("click", function () { self.planning = false; self.next(); });
  };

  Practice.prototype.turn = function () {
    var st = this.st;
    return st.order.length === 4 ? st.winner : BT.nextSeat(st.order[st.order.length - 1]);
  };

  Practice.prototype.legalCards = function (seat) {
    var st = this.st, hand = st.hands[seat].slice();
    if (st.order.length === 4 || !st.led) return hand;
    var follow = hand.filter(function (c) { return BT.suitOf(c) === st.led; });
    return follow.length ? follow : hand;
  };

  Practice.prototype.doPlay = function (seat, card) {
    var st = this.st;
    if (st.order.length === 4) { this.tricks.push(this.cur); this.cur = { leader: null, plays: [] }; }
    BT.play(st, seat, card);
    if (!this.cur.plays.length) this.cur.leader = seat;
    this.cur.plays.push({ seat: seat, card: toCard(card) });
    this.waiting = false;
    this.table.playable = {}; this.table.turnSeat = null;
    this.table.render(seat);
    if (st.order.length === 4 && st.won.NS + st.won.EW === 13) { this.finish(); return; }
    this.next();
  };

  // מי משחק עכשיו: אצלנו הקלפים החוקיים נפתחים, ואצל ההגנה רק מסגרת התור
  Practice.prototype.next = function () {
    if (this.planning) {   // אחרי ההובלה, לפני הקלף הראשון שלנו: שאלות התכנון
      this.table.turnSeat = null; this.table.playable = {}; this.table.render();
      this.renderBrief(); if (isTrumpDeal(this.deal)) this.renderLosers(); else this.renderSafeTricks(); this.status("");   // 20.11.2026, איציק: ב-NT לקיחות בטוחות, בחוזה שליט מפסידים
      return;
    }
    var seat = this.turn(), st = this.st;
    this.table.turnSeat = seat;
    if (MINE[seat]) {
      this.waiting = true;
      this.status("תורנו לשחק מ" + (seat === "S" ? "דרום, הכרוז" : "צפון, הדומם") + ". לוחצים על קלף.");
      this.table.playable = {}; this.table.playable[seat] = this.legalCards(seat);
      this.table.render();
    } else {
      this.status("ההגנה משחקת...");
      this.table.playable = {};
      this.table.render();
      this.later(function () { this.defend(seat); }, st.order.length === 4 ? 1200 : 650);
    }
  };

  // החלפת קלפים ישירות על השולחן: לוחצים על קלף ואז על קלף ביד אחרת, והם מתחלפים
  Practice.prototype.toggleSwap = function () {
    var btn = this.root.querySelector('[data-a="swap"]');
    var left = BT.SEATS.reduce(function (n, s) { return n + this.st.hands[s].length; }.bind(this), 0);
    if (!this.table.swap && left === 0) { this.status("כל הקלפים כבר שוחקו. אפשר להתחיל מחדש."); return; }
    this.table.swap = !this.table.swap; this.table.sel = null;
    if (this.table.swap) {
      this.table.reveal = true;
      var rv = this.root.querySelector('[data-a="reveal"]'); if (rv) rv.textContent = "הסתר את הידיים";
      btn.textContent = "סיום החלפת קלפים";
      this.say("מצב החלפה: לוחצים על קלף ואחר כך על קלף ביד אחרת, והם מתחלפים. ההחלפה נשמרת גם אחרי התחלה מחדש.");
    } else {
      btn.textContent = "החלפת קלפים";
      if (this.waiting) { var seat = this.turn(); this.table.playable = {}; this.table.playable[seat] = this.legalCards(seat); }
    }
    this.table.render();
  };

  Practice.prototype.swapClick = function (e) {
    var el = e.target.closest ? e.target.closest(".rank-btn") : null; if (!el) return;
    var panel = el.closest(".seat-panel"), seat = panel && panel.getAttribute("data-seat"), c = el.getAttribute("data-c");
    if (!seat || !c) return;
    var t = this.table;
    if (!t.sel) { t.sel = c; t.selSeat = seat; t.render(); return; }
    if (t.sel === c) { t.sel = null; t.render(); return; }
    if (t.selSeat === seat) { t.sel = c; t.selSeat = seat; t.render(); return; }   // אותה יד: מחליפים את הבחירה
    var a = t.sel, sa = t.selSeat, st = this.st;
    var swapIn = function (arr, out, inn) { var k = arr.indexOf(out); if (k >= 0) arr[k] = inn; };
    swapIn(st.hands[sa], a, c); swapIn(st.hands[seat], c, a);
    // שומרים גם בלוח עצמו, כדי שהתחלה מחדש תשמור את ההחלפה
    var RK = "AKQJT98765432", hs = {}; for (var k in this.deal.hands) hs[k] = this.deal.hands[k];
    var edit = function (s, out, inn) {
      var p = hs[s].split("."), so = "SHDC".indexOf(out[1]), si = "SHDC".indexOf(inn[1]);
      p[so] = p[so].replace(out[0], ""); p[si] = (p[si] + inn[0]).split("").sort(function (x, y) { return RK.indexOf(x) - RK.indexOf(y); }).join("");
      hs[s] = p.join(".");
    };
    edit(sa, a, c); edit(seat, c, a);
    this.deal.hands = hs; this.table.deal = this.deal;
    t.sel = null; t.selSeat = null; t.render();
  };

  Practice.prototype.click = function (e) {
    if (this.table.swap) { this.swapClick(e); return; }
    if (!this.waiting || this.done) return;
    var el = e.target.closest ? e.target.closest(".rank-btn") : null;
    if (!el || el.disabled) return;
    var card = el.getAttribute("data-c"), seat = this.turn();
    if (this.legalCards(seat).indexOf(card) < 0) return;
    this.doPlay(seat, card);
  };

  Practice.prototype.defend = function (seat) {
    var st = this.st;
    if (st.order.length === 4) { this.tricks.push(this.cur); this.cur = { leader: null, plays: [] }; st.hl = []; }
    var legal = this.legalCards(seat).map(toCard), pick = null;
    // כלל ההגנה: מי שמוביל לקיחה חדשה חוזר בסדרה שהשותף הוביל בפתיחה (אם נשארו לו בה קלפים). הפותר בוחר רק איזה קלף מהסדרה
    var perfect = !!(window.LESSON && window.LESSON.perfectDefence);   // הגנה מושלמת: בלי כללי עזר, הפותר רואה את כל הידיים
    var openSuit = this.deal.lead.split(":")[1][1], partnerOpened = this.deal.lead.split(":")[0] === BT.nextSeat(BT.nextSeat(seat));
    if (!perfect && !this.cur.plays.length && partnerOpened) {
      var back = legal.filter(function (c) { return c.suit === openSuit; });
      if (back.length) legal = back;
    }
    var prefer = perfect ? null : this.thirdHandCard(seat, legal);
    if (legal.length === 1) pick = legal[0];
    else if (typeof window.ddsDefenceCard === "function") {
      var hands = {};
      BT.SEATS.forEach(function (s) { hands[s] = st.hands[s].map(toCard); });
      var state = {
        hands: hands,
        completedTricks: this.tricks.map(function (t) { return { plays: t.plays }; }),
        currentTrick: { leader: this.cur.leader || seat, plays: this.cur.plays }
      };
      try {
        pick = window.ddsDefenceCard(state, seat, {
          strain: (/^[0-9]([SHDC])$/.exec(this.deal.contract || "") || [0, "NT"])[1], declarer: this.deal.declarer, dummy: BT.nextSeat(BT.nextSeat(this.deal.declarer)),
          legal: legal, samples: 30, prefer: prefer, perfect: perfect
        });
      } catch (err) { if (window.console) console.warn("הפותר נכשל, משחקים קלף נמוך", err); }
    }
    if (!pick) pick = prefer || legal.slice().sort(function (a, b) { return a.rank - b.rank; })[0];
    this.doPlayDefender(seat, toStr(pick));
  };

  // שלישי בלקיחה שם קלף גבוה כשצריך (איציק, 14.11.2026: מזרח שם קלף קטן במקום T, וההגנה צריכה ללמד נכון).
  // מחזיר את הקלף שהכלל מעדיף, או null. הפותר מקבל אותו כהעדפה ובוחר בו רק אם הוא לא עולה בלקיחה.
  Practice.prototype.thirdHandCard = function (seat, legal) {
    var plays = this.cur.plays;
    if (plays.length !== 2) return null;
    var led = plays[0].card.suit, trump = this.st.trump;
    var mine = legal.filter(function (c) { return c.suit === led; });
    if (mine.length < 2) return null;
    if (trump && trump !== led && plays[1].card.suit === trump) return null;   // השני חתך
    var partner = plays[0].card.rank, second = plays[1].card.suit === led ? plays[1].card.rank : 0;
    var best = Math.max(partner, second);
    if (partner >= second && partner >= 10) return null;   // השותף הוביל קלף גבוה והוא מנצח: לא עולים עליו
    var cands = mine.filter(function (c) { return c.rank > best; }).sort(function (a, b) { return b.rank - a.rank; });
    if (!cands.length) return null;
    var dummy = BT.nextSeat(BT.nextSeat(this.deal.declarer));
    var dum = this.st.hands[dummy].map(toCard).filter(function (c) { return c.suit === led; }).map(function (c) { return c.rank; });
    var pick = cands[0];
    if (BT.nextSeat(seat) === dummy) {
      // הדומם משחק אחרון: הקלף הזול שמנצח גם את הגבוה של הדומם
      var dTop = dum.length ? Math.max.apply(null, dum) : 0;
      var over = cands.filter(function (c) { return c.rank > dTop; });
      if (over.length) pick = over[over.length - 1];
    } else {
      // הדומם כבר שיחק ונשאר לו קלף גבוה מתחת לקלף שלנו: שומרים את הגבוה מעליו ושמים את הבא (עקיפה נגד הדומם)
      var hon = dum.filter(function (r) { return r >= 10 && r < pick.rank; });
      if (hon.length) {
        var dh = Math.max.apply(null, hon);
        var lower = cands.filter(function (c) { return c.rank < dh && c.rank >= 9; });
        if (lower.length) pick = lower[0];
      }
    }
    // מקלפים רצופים ביד שמים את הנמוך
    var has = function (r) { return mine.filter(function (c) { return c.rank === r; })[0]; };
    while (pick.rank - 1 > best && has(pick.rank - 1)) pick = has(pick.rank - 1);
    return pick;
  };

  // כמו doPlay, אבל הלקיחה הקודמת כבר נסגרה ב-defend
  Practice.prototype.doPlayDefender = function (seat, card) {
    var st = this.st;
    BT.play(st, seat, card);
    if (!this.cur.plays.length) this.cur.leader = seat;
    this.cur.plays.push({ seat: seat, card: toCard(card) });
    this.table.render(seat);
    if (st.order.length === 4 && st.won.NS + st.won.EW === 13) { this.finish(); return; }
    this.next();
  };

  Practice.prototype.finish = function () {
    this.done = true; this.waiting = false;
    this.table.turnSeat = null; this.table.playable = {}; this.table.render();
    var n = this.st.won.NS, need = this.deal.needed;
    if (window.LESSON_TEXTS && (this.deal.topic === "establish" || /^unblock/.test(this.deal.topic || "") || this.deal.topic === "holdup")) this.say('<div class="post-expl">' + explainLesson(this.deal, this.st) + "</div>"); else
    if ((this.deal.topic === "develop" || this.deal.topic === "develop-finesse") && window.DEVELOP_TEXTS) this.say('<div class="post-expl">' + explainDevelop(this.deal, this.st) + "</div>"); else
    if (this.deal.keyTricks != null) this.say('<div class="post-expl">' + (this.st.won.NS >= this.deal.needed ? explainTricks(this.deal, this.st, true) + boardNote(this.deal) : explainTricks(this.deal, this.st) + explainBlock(this.deal, this.st)) + "</div>"); else
    this.say('<div class="post-expl">' + explainTricks(this.deal, this.st) + (this.deal.topic ? explainSuit(this.deal, this.st) : isTrumpDeal(this.deal) ? explainTrump(this.deal, this.st) : explainBoard(this.deal, this.st)) + boardNote(this.deal) + "</div>");
    this.root.querySelector('[data-a="editexpl"]').style.display = "";
    this.table.showEnd(); var rvb = this.root.querySelector('[data-a="reveal"]'); if (rvb) rvb.textContent = "הסתר את הידיים";   // 21.11.2026: סוף משחק, הלקיחה האחרונה יורדת והידיים על השולחן
    if (this.onLessonEnd && this.i >= this.deals.length - 1) { var eb = this.root.querySelector('[data-a="next"]'); eb.textContent = "סיום השיעור"; eb.style.display = ""; }   // 28.11.2026: אחרי הלוח האחרון בשיעור מופיע "סיום השיעור"
    this.status(n >= need ? "הלוח נגמר והחוזה בוצע. ההסבר בחלון ההוראות." : "הלוח נגמר והחוזה נפל. ההסבר בחלון ההוראות.");   // 20.11.2026: השורה נשארה "ההגנה משחקת..." ונראה שהמשחק נתקע
    var pb = this.root.querySelector(".pbody"); if (pb) pb.scrollTop = 0;
    var sc = pb && pb.closest ? pb.closest(".student-panel, .side, aside") : null; if (sc) sc.scrollTop = 0;
  };

  // עריכת ההסבר שאחרי הלוח: כותבים ישר בטקסט. "שמור הסבר" שומר קובץ (תיקיית הפרויקט עם tools/serve.mjs, אחרת הורדה) עם הטקסט המקורי והמתוקן
  Practice.prototype.editExplanation = function () {
    var box = this.root.querySelector(".post-expl") || this.root.querySelector(".pbody"), btn = this.root.querySelector('[data-a="editexpl"]');
    if (!box) return;
    if (box.contentEditable !== "true") {
      this.explOrig = box.innerHTML; box.contentEditable = "true"; box.style.outline = "2px dashed #888"; box.focus();
      btn.textContent = "שמור הסבר"; return;
    }
    box.contentEditable = "false"; box.style.outline = ""; btn.textContent = "עריכת ההסבר";
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    var name = "הסבר אחרי לוח " + (this.before + this.i + 1) + " " + p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear() + ".json";
    var data = JSON.stringify({ board: this.before + this.i + 1, title: this.name, contract: this.deal.contract, lead: this.deal.lead, finesse: this.deal.finesse, hands: this.deal.hands, tricksNS: this.st.won.NS, original: this.explOrig, edited: box.innerHTML }, null, 1);
    fetch("/save?name=" + encodeURIComponent(name), { method: "POST", body: data }).then(function (r) {
      if (!r.ok) throw new Error("save"); window.alert("נשמר בתיקיית הפרויקט: " + name);
    }).catch(function () {
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/json" })); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
    });
  };

  // הסבר אחרי כל לוח: מה עשינו בסדרת העקיפה, איפה היה הקלף הגבוה החסר, ולמה העקיפה הצליחה או נכשלה
  var HE_SEAT = { N: "צפון", E: "מזרח", S: "דרום", W: "מערב" };
  var FORK_LABEL = { 1: "A-Q", 2: "Q", 3: "K-J", 4: "A-Q-T", 5: "A-J-T", 6: "A" };

  // לקיחות צפון-דרום לפי הסדרה של הקלף שלקח את הלקיחה (בשליט חיתוך נספר בסדרת השליט): { S: ["A","K"], H: [], D: [...], C: [] }
  function tricksBySuit(st) {
    var out = { S: [], H: [], D: [], C: [] };
    st.hist.forEach(function (t) {
      if (t.winner !== "N" && t.winner !== "S") return;
      var c = t.cards[t.winner]; out[c[1]].push(c[0]);
    });
    return out;
  }

  // "איך לקחנו את הלקיחות": לכל סדרה כמה לקיחות לקחנו ובאילו קלפים, ובסוף הסכום
  function explainTricks(deal, st, headOnly) {
    var by = tricksBySuit(st), trump = isTrumpDeal(deal) ? deal.contract[1] : null;
    var order = trump ? [trump].concat(SUIT_ORDER.filter(function (s) { return s !== trump; })) : SUIT_ORDER;
    var lines = [], counts = [];
    order.forEach(function (s) {
      var r = by[s]; if (!r.length) return;
      r.sort(function (a, b) { return RK.indexOf(a) - RK.indexOf(b); });
      counts.push(r.length);
      lines.push("ב<bdi>" + SYM[s] + "</bdi>" + (s === trump ? ", השליט," : "") + " לקחנו " + (r.length === 1 ? "לקיחה אחת." : "<bdi>" + r.length + "</bdi> לקיחות."));
    });
    var n = st.won.NS;
    var ct = "<bdi>" + deal.contract.replace(/^([0-9])([SHDC])$/, function (m, k, x) { return SYM[x] + k; }) + "</bdi>";
    var head = n >= deal.needed ? "החוזה " + ct + " בוצע.<br>לקחנו <bdi>" + n + "</bdi> לקיחות." : "החוזה " + ct + " נכשל.<br>לקחנו <bdi>" + n + "</bdi> לקיחות, והחוזה דרש <bdi>" + deal.needed + "</bdi>.";
    if (headOnly) return "<div><b>" + head + "</b></div>";
    return "<div><b>" + head + "</b><br>" + lines.join("<br>") + "</div>";
  }

  // "למה החוזה נפל?": רק כשהחוזה נפל. info: { did, good, miss, kSeat, forkCard, tricks }
  function cntHe(n) { return n === 0 ? "אף לקיחה" : n === 1 ? "לקיחה אחת" : "<bdi>" + n + "</bdi> לקיחות"; }
  function whyFailed(deal, st, info) {
    var n = st.won.NS, need = deal.needed;
    if (n >= need) return "";
    var short = need - n, L = [];
    L.push("היינו צריכים <bdi>" + need + "</bdi> לקיחות ולקחנו רק <bdi>" + n + "</bdi>.");
    if (info.did && !info.good) {
      var who = HE_SEAT[info.kSeat];
      L.push("ה-<bdi>" + info.miss + "</bdi> היה אצל " + who + "." + (info.forkCard
        ? " " + who + " משחק אחרי ה-<bdi>" + info.forkCard + "</bdi> שלנו, ולוקח " + (info.forkCard === "Q" ? "אותה" : "אותו") + " ב-<bdi>" + info.miss + "</bdi>." : ""));
      L.push("העקיפה נכשלה, ובסדרה לקחנו רק " + cntHe(info.tricks) + ".");
    }
    L.push((short === 1 ? "חסרה לנו לקיחה אחת" : "חסרות לנו " + cntHe(short)) + ", ולכן החוזה נפל.");
    return '<div style="margin-top:10px;"><b>למה החוזה נפל?</b><br>' + L.join("<br>") + "</div>";
  }

  // הסבר אחרי לוח בחוזה שליט: הסדרה שחסר בה K (או Q), מהיכן מובילים, ואיפה הקלף היה
  function explainTrump(deal, st) {
    var f = deal.finesse, k = SUIT_ORDER.indexOf(f), sym = "<bdi>" + SYM[f] + "</bdi>";
    var ours = ranksOf(deal.hands.N, f).concat(ranksOf(deal.hands.S, f));
    var miss = ours.indexOf(13) < 0 ? "K" : "Q";
    var kSeat = deal.hands.E.split(".")[k].indexOf(miss) >= 0 ? "E" : "W";
    var qSeat = ranksOf(deal.hands.N, f).indexOf(12) >= 0 ? "N" : "S";   // היד עם המזלג: ה-Q
    var forkSeat = miss === "K" ? qSeat : (ranksOf(deal.hands.N, f).indexOf(13) >= 0 ? "N" : "S");
    var leadFrom = forkSeat === "N" ? "S" : "N";
    var second = leadFrom === "N" ? "E" : "W";
    var good = kSeat === second;
    var inSuit = st.hist.filter(function (t) { return t.led === f; });
    var first = inSuit.filter(function (t) { return t.order[0] === "N" || t.order[0] === "S"; })[0];
    var did = !!first && first.order[0] === leadFrom;
    var tricks = inSuit.filter(function (t) { return t.winner === "N" || t.winner === "S"; }).length;
    var what = "הובלה של קלף קטן מ" + HE_SEAT[leadFrom] + " לכיוון ה-<bdi>" + (miss === "K" ? "Q" : "K") + "</bdi> ב" + HE_SEAT[forkSeat];
    var did1 = "הובלנו קלף קטן מ" + HE_SEAT[leadFrom] + " לכיוון ה-<bdi>" + (miss === "K" ? "Q" : "K") + "</bdi> ב" + HE_SEAT[forkSeat];
    var l1 = "בסדרת " + sym + " חסר לנו ה-<bdi>" + miss + "</bdi>. " + (!first ? "לא שיחקנו בסדרה בכלל. העקיפה היא " + what + "."
      : did ? "עקפנו נכון. " + did1 + "." : "הובלנו מ" + HE_SEAT[first.order[0]] + ", ולכן לא עקפנו. העקיפה היא " + what + ".");
    var l2 = "ה-<bdi>" + miss + "</bdi> היה אצל " + HE_SEAT[kSeat] + ", שמשחק " + (good ? "לפני" : "אחרי") + " " + HE_SEAT[forkSeat] + ". " +
      (good ? (did ? "לכן העקיפה הצליחה." : "אילו עקפנו, העקיפה הייתה מצליחה.") : (did ? "לכן העקיפה נכשלה." : "אילו עקפנו, העקיפה הייתה נכשלת."));
    var forkHi = miss === "K" ? "Q" : "K";
    var l3 = good ? "אם " + HE_SEAT[kSeat] + " משחק את ה-<bdi>" + miss + "</bdi> מיד, לוקחים אותו עם ה-<bdi>A</bdi>. אם " + HE_SEAT[kSeat] + " משחק קלף קטן, שמים את ה-<bdi>" + forkHi + "</bdi>." : (did ? "" : "אין דרך לדעת איפה ה-<bdi>" + miss + "</bdi>. הסיכוי שהוא אצל היריב הנכון הוא <bdi>50</bdi> אחוז.");
    return '<div style="margin-top:10px;"><b>הסבר</b><br>' + [l1, l2, l3].filter(Boolean).join("<br>").replace(/\. (?=\S)/g, ".<br>") + "</div>" +
      whyFailed(deal, st, { did: did, good: good, miss: miss, kSeat: kSeat, forkCard: miss === "K" ? "Q" : "J", tricks: tricks });
  }

  // הסבר אחרי לוח הגבהה או פיתוח (נכתב 11.11.2026, ממתין לאישור איציק)
  // הסבר שנכתב ללוח עצמו (deal.expl). הסדרות מוחלפות באקראי בכל טעינה, ולכן הסמלים נכנסים מ-deal.key ומ-deal.threat
  // שיעור חסימה (block-lab, 25.11.2026): בכל סדרה שעלולה להיחסם, האם נחסמה. deal.keyTricks = { סדרה: הלקיחות בה בקו הנכון (פותר) }
  function explainBlock(deal, st) {
    var ten = function (t) { return t; }, L = [], lost = [];
    Object.keys(deal.keyTricks).forEach(function (key) {
      var sym = "<bdi>" + SYM[key] + "</bdi>", x = shortLong(deal, key), can = deal.keyTricks[key];
      var got = tricksBySuit(st)[key].length;   // לפי הקלף הזוכה, כמו הסיכום למעלה (חיתוך לא נספר כלקיחה בסדרה)
      if (L.length) L.push("");
      L.push("בסדרת " + sym + " יש לנו <bdi>" + ten(x.longCards) + "</bdi> " + SEAT_HE2[x.longSeat] + " ו-<bdi>" + ten(x.shortCards) + "</bdi> " + SEAT_HE2[x.shortSeat] + ".");
      L.push("כשמשחקים בה בסדר הנכון, לוקחים בה " + cntHe(can) + ". לקחנו בה " + cntHe(got) + ".");
      L.push(got >= can ? "הסדרה לא נחסמה." : "הסדרה נחסמה, ולא הגענו לכל הלקיחות שלה.");
      if (got < can) lost.push("בסדרת " + sym + " הפסדנו " + cntHe(can - got) + " בגלל החסימה.");
    });
    var out = '<div style="margin-top:10px;"><b>הסבר</b><br>' + L.join("<br>") + "</div>";
    var n = st.won.NS, need = deal.needed;
    if (n >= need && lost.length) out = out.slice(0, -6) + "<br>החוזה בוצע בכל זאת, כי לקחנו לקיחה נוספת בסדרה אחרת.</div>";
    if (n < need) out += '<div style="margin-top:10px;"><b>למה החוזה נפל?</b><br>היינו צריכים <bdi>' + need + "</bdi> לקיחות ולקחנו רק <bdi>" + n + "</bdi>.<br>" +
      (lost.length ? "" : "הלקיחות שחסרו הלכו בסדרות האחרות.<br>") + (need - n === 1 ? "חסרה לנו לקיחה אחת" : "חסרות לנו " + cntHe(need - n)) + ", ולכן החוזה נפל.</div>";
    return out;
  }
  function boardNote(deal) {
    if (!deal.expl) return "";
    var t = deal.expl.replace(/«סדרה»/g, "<bdi>" + SYM[deal.key] + "</bdi>").replace(/«איום»/g, "<bdi>" + SYM[deal.threat] + "</bdi>");
    return '<div style="margin-top:10px;"><b>בלוח הזה</b><br>' + t + "</div>";
  }

  // שיעור 3, פיתוח סדרה (topic "develop", חוזה NT): ההסבר אחרי הלוח בנוסח של איציק (20.11.2026).
  // הנוסחים ב-app/develop-texts.js. הבדיקה: tools/develop-scale.mjs
  function finInfo(deal, key) {   // עקיפה על ה-Q בפיתוח: היד הארוכה (עם K J T), מאיפה מובילים, ומי מחזיק את ה-Q
    var H = deal.hands, k = SUIT_ORDER.indexOf(key), lN = H.N.split(".")[k].length, lS = H.S.split(".")[k].length;
    var LH = lN >= lS ? "N" : "S", qs = H.E.split(".")[k].indexOf("Q") >= 0 ? "E" : "W";
    var HE = { N: "צפון", E: "מזרח", S: "דרום", W: "מערב" };
    return { LH: LH, qs: qs, good: (LH === "N" && qs === "W") || (LH === "S" && qs === "E"), from: LH === "N" ? "מהיד" : "מהדומם", to: LH === "N" ? "הדומם" : "היד",
      where: LH === "N" ? "בדומם" : "ביד", seatLong: HE[LH], qHolder: HE[qs], can: Math.max(lN, lS) - (deal.give || 1) };
  }
  function devFill(key, v) {
    var T = window.DEVELOP_TEXTS || {}, t = T[key] || "";
    return t.replace(/\{([^}]+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; });
  }
  function bCnt(n) { return n === 0 ? "באף לקיחה" : n === 1 ? "בלקיחה אחת" : "ב-<bdi>" + n + "</bdi> לקיחות"; }
  function cardB(c) { return "<bdi>" + SYM[c[1]] + c[0] + "</bdi>"; }
  function suitCardsB(hand, s) { var x = hand.split(".")[SUIT_ORDER.indexOf(s)]; return "<bdi>" + SYM[s] + x.split("").join(" ") + "</bdi>"; }
  function sumParts(parts) {   // [[n, suit], ...] -> שורת פירוט הלקיחות לפי סדרה
    var t = parts.map(function (p, k) {
      var sy = "<bdi>" + SYM[p[1]] + "</bdi>";
      if (k === 0) return (p[0] === 1 ? "לקיחה אחת" : "<bdi>" + p[0] + "</bdi> לקיחות") + " ב" + sy;
      return (p[0] === 1 ? "לקיחה אחת" : "<bdi>" + p[0] + "</bdi>") + " ב" + sy;
    });
    var last = t[t.length - 1];
    return t.length > 1 ? t.slice(0, -1).join(", ") + (last.indexOf("<bdi>") === 0 ? " ו-" : " ו") + last : t[0];
  }
  function explainDevelop(deal, st) {
    var key = deal.key, thr = deal.threat, H = deal.hands, HE = { N: "צפון", E: "מזרח", S: "דרום", W: "מערב" };
    var sym = "<bdi>" + SYM[key] + "</bdi>", tsym = "<bdi>" + SYM[thr] + "</bdi>";
    var v = { "סדרה": sym, "איום": tsym, "לקחנו": st.won.NS, "דרש": deal.needed };
    var hist = st.hist, isNS = function (x) { return x === "N" || x === "S"; };
    var inKey = hist.filter(function (t) { return t.led === key; });
    var nsKey = inKey.filter(function (t) { return isNS(t.winner); }).length, ewKey = inKey.length - nsKey;
    var first = -1; hist.some(function (t, i) { if (t.led === key && isNS(t.order[0])) { first = i; return true; } return false; });
    v["לקיחה"] = "<bdi>" + (first + 1) + "</bdi>";
    v["הגנה_בסדרה"] = bCnt(ewKey); v["אנחנו_בסדרה"] = bCnt(nsKey);
    var tE = ranksOf(H.E, thr).length, tW = ranksOf(H.W, thr).length, thSeat = tW >= tE ? "W" : "E";
    v["מאיים"] = HE[thSeat]; v["קלפי_איום"] = suitCardsB(H[thSeat], thr); v["מספר_איום"] = "<bdi>" + Math.max(tE, tW) + "</bdi>";
    var miss = ["A", "K", "Q"].filter(function (r) { return H.N.split(".")[SUIT_ORDER.indexOf(key)].indexOf(r) < 0 && H.S.split(".")[SUIT_ORDER.indexOf(key)].indexOf(r) < 0; });
    var give = deal.give || miss.length; miss = miss.slice(0, give);
    var holder = function (r) { return H.E.split(".")[SUIT_ORDER.indexOf(key)].indexOf(r) >= 0 ? "E" : "W"; };
    var kE = ranksOf(H.E, key).length, kW = ranksOf(H.W, key).length, rounds = Math.max(kE, kW);
    var longLen = Math.max(ranksOf(H.N, key).length, ranksOf(H.S, key).length), can = longLen - give;
    v["דומם"] = suitCardsB(H.N, key); v["יד"] = suitCardsB(H.S, key); v["סיבובים"] = "<bdi>" + rounds + "</bdi>"; v["אפשר"] = "<bdi>" + can + "</bdi>";
    if (give === 1) {
      var hs = holder(miss[0]), others = (hs === "E" ? kE : kW) - 1;
      v["חסר"] = "<bdi>" + miss[0] + "</bdi>"; v["מחזיק_חסר"] = HE[hs]; v["קלף_חסר"] = cardB(miss[0] + key);
      v["עם_קלפים"] = others === 0 ? "בלי קלפים נוספים בסדרה" : others === 1 ? "יחד עם עוד קלף אחד בסדרה" : "יחד עם עוד <bdi>" + others + "</bdi> קלפים בסדרה";
    } else {
      v["חסר_א"] = "<bdi>" + miss[0] + "</bdi>"; v["חסר_ב"] = "<bdi>" + miss[1] + "</bdi>";
      v["מחזיק_א"] = HE[holder(miss[0])]; v["מחזיק_ב"] = HE[holder(miss[1])];
      v["קלף_א"] = cardB(miss[0] + key); v["קלף_ב"] = cardB(miss[1] + key);
    }
    var made = st.won.NS >= deal.needed, B = function (t) { return "<b>" + t + "</b>"; }, out = [];
    var fin = deal.topic === "develop-finesse" ? finInfo(deal, key) : null;
    if (fin) { v["חסר_א"] = "<bdi>A</bdi>"; v["חסר_ב"] = "<bdi>Q</bdi>"; v["מחזיק_א"] = HE[holder("A")]; v["מחזיק_ב"] = HE[holder("Q")];
      v["מ_קצרה"] = fin.from; v["אל_ארוכה"] = fin.to; v["מחזיק_קווין"] = fin.qHolder; v["ארוכה_מושב"] = fin.seatLong; v["קלף_קווין"] = cardB("Q" + key); }
    var missLine = fin ? devFill(holder("A") === holder("Q") ? "missTwoSame" : "missTwoSplit", v) + "<br>" + devFill("finHow", v) + "<br>" + devFill(fin.good ? "finQGood" : "finQBad", v)
      : give === 1 ? devFill("missOne", v) : devFill(holder(miss[0]) === holder(miss[1]) ? "missTwoSame" : "missTwoSplit", v);
    if (made) {
      out.push(devFill("madeOpen", v) + "<br>" + (first < 0 ? "" : devFill(first + 1 <= 3 ? "madeEarly" : "madeLate", v)));
      out.push(B(devFill("howTitle", v)) + "<br>" + [devFill("holdings", v), missLine, devFill(give === 1 ? "winOne" : "winTwo", v), devFill("rounds", v), devFill("total", v)].join("<br>"));
      out.push(B(devFill(first >= 0 && first + 1 <= 3 ? "whyTitleEarly" : "whyTitle", v)) + "<br>" +
        [devFill(Math.max(tE, tW) >= 5 ? "whyLong" : "whyShort", v), devFill("whyDelay", v), devFill("whyRule", v)].join("<br>"));
    } else {
      out.push(devFill("downOpen", v) + "<br>" + devFill(first < 0 ? (inKey.length ? "downTheirs" : "downNever") : first + 1 <= 3 ? "downEarly" : "downLate", v));
      // למה החוזה נפל: הולכים על הלקיחות לפי הסדר
      var F = [], t0 = hist[0], lc = t0.cards[t0.order[0]];
      F.push(devFill(isNS(t0.winner) ? "failLeadWon" : "failLeadLost", { "מוביל": HE[t0.order[0]], "קלף_הובלה": cardB(lc), "קלף_זוכה": cardB(t0.cards[t0.winner]) }));
      var nsThr = (H.N.split(".")[SUIT_ORDER.indexOf(thr)] + H.S.split(".")[SUIT_ORDER.indexOf(thr)]).split("").filter(function (r) { return "AKQ".indexOf(r) >= 0; });
      var used0 = t0.led === thr && isNS(t0.winner) ? t0.cards[t0.winner][0] : null;
      if (t0.led === thr && isNS(t0.winner)) {
        var left = nsThr.filter(function (r) { return r !== used0; }).map(function (r) { return cardB(r + thr); });
        if (left.length === 1) F.push(devFill("failStopOne", { "איום": tsym, "עוצרים": left[0].replace("<bdi>", "<bdi>") }));
        else if (left.length > 1) F.push(devFill("failStopMany", { "איום": tsym, "עוצרים": left.join(" ו-") }));
      }
      var keyWon = -1; hist.some(function (t, i) { if (t.led === key && !isNS(t.winner)) { keyWon = i; return true; } return false; });
      var stop = keyWon >= 0 ? keyWon : hist.length;
      var gaveN = 0;
      for (var i = 1; i < stop; i++) {
        var t = hist[i];
        if (!isNS(t.winner) && t.led !== key && t.led !== thr) F.push(devFill(gaveN++ ? "failGaveMore" : "failGave", { "סדרה": sym, "סדרה_אחרת": "<bdi>" + SYM[t.led] + "</bdi>", "זוכה": HE[t.winner], "קלף": cardB(t.cards[t.winner]) }));
        else if (t.led === thr && !isNS(t.order[0]) && isNS(t.winner)) F.push(devFill("failReturn", { "זוכה": HE[t.order[0]], "איום": tsym, "קלף": cardB(t.cards[t.winner]) }));
      }
      if (fin) { var qT = inKey.filter(function (t) { return !isNS(t.winner) && t.cards[t.winner][0] === "Q"; })[0]; if (qT && fin.good) F.push(devFill("failQ", v)); }
      if (keyWon >= 0) F.push(devFill(isNS(hist[keyWon].order[0]) ? "failKeyWon" : "failKeyTheirs", { "סדרה": sym, "זוכה": HE[hist[keyWon].winner], "קלף": cardB(hist[keyWon].cards[hist[keyWon].winner]) }));
      var after = hist.slice(keyWon >= 0 ? keyWon + 1 : stop);
      var ran = after.filter(function (t) { return t.led === thr && !isNS(t.winner); }).length;
      if (ran && keyWon >= 0) F.push(devFill("failThreatRan", { "איום": tsym, "מאיים": HE[thSeat], "לקיחות_איום": bCnt(ran) }));
      var rest = {}, restParts = [];
      after.forEach(function (t) { if (!isNS(t.winner) && t.led !== key && !(ran && keyWon >= 0 && t.led === thr)) rest[t.led] = (rest[t.led] || 0) + 1; });
      SUIT_ORDER.forEach(function (s2) { if (rest[s2]) restParts.push([rest[s2], s2]); });
      if (restParts.length) F.push(devFill("failRest", { "פירוט": sumParts(restParts).replace(/^(<bdi>|לקיחה)/, function (m) { return m === "לקיחה" ? "לקיחה" : "-<bdi>"; }) }));
      out.push(B(devFill("failTitle", v)) + "<br>" + F.join("<br>"));
      var safe = safeBySuit(deal), parts = [[can, key]], tot = can;
      SUIT_ORDER.forEach(function (s2) { if (s2 !== key && safe[s2]) { parts.push([safe[s2], s2]); tot += safe[s2]; } });
      var X = [fin ? devFill("fixFin", v) + "<br>" + devFill(fin.good ? "finQGood" : "finQBad", v) : devFill("fixStart", v), devFill(give === 1 ? "fixOne" : "fixTwo", v), devFill("fixRounds", v), devFill("fixTotal", { "פירוט": sumParts(parts) })];
      if (tot >= deal.needed) X.push(devFill("fixEnd", { "סהכ": "<bdi>" + tot + "</bdi>" }));
      out.push(B(devFill("fixTitle", v)) + "<br>" + X.join("<br>"));
    }
    return out.map(function (p) { return '<div style="margin-top:10px;">' + p + "</div>"; }).join("");
  }

  // שיעורים 2, 4, 6: ההסבר אחרי הלוח בנוסח של איציק (20.11.2026). הנוסחים ב-app/lesson-texts.js,
  // הקו המיטבי של כל לוח בסוף lesson.js (tools/teach-best.mjs). הבדיקות: tools/raise-scale.mjs, raise-trump-scale.mjs, block-scale.mjs, holdup-scale.mjs
  function ltFill(key, v) {
    var t = (window.LESSON_TEXTS || {})[key] || "";
    return t.replace(/\{([^}]+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; });
  }
  function ordRounds(list) {   // [1,4] -> רשימת סיבובים במילים
    var O = ["", "הראשון", "השני", "השלישי", "הרביעי", "החמישי", "השישי"];
    var t = list.map(function (r) { return "בסיבוב " + (O[r] || "ה-<bdi>" + r + "</bdi>"); });
    return t.length > 1 ? t.slice(0, -1).join(", ") + " ו" + t[t.length - 1] : t[0];
  }
  function cntParts(by, order) {   // {S:1,H:2} -> פירוט לקיחות לפי סדרה
    var parts = []; order.forEach(function (s) { if (by[s]) parts.push([by[s], s]); });
    return parts.length ? sumParts(parts) : "";
  }
  function explainLesson(deal, st) {
    var key = deal.key, thr = deal.threat, H = deal.hands, HE = { N: "צפון", E: "מזרח", S: "דרום", W: "מערב" };
    var isNS = function (x) { return x === "N" || x === "S"; }, hist = st.hist;
    var trump = isTrumpDeal(deal) ? deal.contract[1] : null;
    var order = trump ? [trump].concat(SUIT_ORDER.filter(function (s) { return s !== trump; })) : SUIT_ORDER;
    var sym = "<bdi>" + SYM[key] + "</bdi>", tsym = thr ? "<bdi>" + SYM[thr] + "</bdi>" : "";
    var ct = "<bdi>" + deal.contract.replace(/^([0-9])([SHDC])$/, function (m, k, x) { return SYM[x] + k; }) + "</bdi>";
    var bestKey = [deal.hands.N, deal.hands.E, deal.hands.S, deal.hands.W, deal.contract || "3NT", deal.lead || ""].join("|");
    var best = (window.LESSON_BEST || {})[bestKey];
    var ns = { S: 0, H: 0, D: 0, C: 0 }, ew = { S: 0, H: 0, D: 0, C: 0 }, ruffs = 0;
    hist.forEach(function (t) {
      var ws = t.cards[t.winner][1], s2 = trump && ws === trump ? trump : t.led;
      if (isNS(t.winner)) ns[s2]++; else { ew[s2]++; if (trump && ws === trump && t.led !== trump) ruffs++; }
    });
    var inKey = hist.filter(function (t) { return t.led === key; });
    var first = -1; hist.some(function (t, i) { if (t.led === key && isNS(t.order[0])) { first = i; return true; } return false; });
    var k = SUIT_ORDER.indexOf(key), lN = H.N.split(".")[k].length, lS = H.S.split(".")[k].length, kE = H.E.split(".")[k].length, kW = H.W.split(".")[k].length;
    var rounds = Math.max(kE, kW);
    var v = { "חוזה": ct, "לקחנו": "<bdi>" + st.won.NS + "</bdi>", "דרש": "<bdi>" + deal.needed + "</bdi>", "סדרה": sym, "איום": tsym,
      "דומם": suitCardsB(H.N, key), "יד": suitCardsB(H.S, key), "סיבובים": "<bdi>" + rounds + "</bdi>",
      "אנחנו_בסדרה": bCnt(ns[key]), "לקחנו_בסדרה": cntHe(ns[key]), "אפשר_בסדרה": best ? cntHe(best.by[key]) : "", "לקיחה": "<bdi>" + (first + 1) + "</bdi>" };
    var made = st.won.NS >= deal.needed, B = function (t) { return "<b>" + t + "</b>"; }, out = [];
    var byText = cntParts(ns, order), bestText = best ? cntParts(best.by, order) : "";
    var bestLine = best ? ltFill("bestTotal", { "פירוט": bestText, "סהכ": "<bdi>" + best.total + "</bdi>" }) : "";
    var defLine = function (skip) { var e = {}; order.forEach(function (s) { if (skip.indexOf(s) < 0) e[s] = ew[s]; }); var t = cntParts(e, order); return t ? ltFill("defRest", { "פירוט": t.replace(/^<bdi>/, "-<bdi>") }) : ""; };
    var splitLine = function () {
      var eC = H.E.split(".")[k], wC = H.W.split(".")[k], b = function (x) { return suitCardsB(x, key); };
      if (!eC.length || !wC.length) { var full = eC.length ? "E" : "W"; return ltFill("splitVoid", { "ריק": HE[full === "E" ? "W" : "E"], "מלא": HE[full], "מספר": "<bdi>" + (eC.length || wC.length) + "</bdi>", "קלפים": b(H[full]) }); }
      if (eC.length === 1 || wC.length === 1) { var one = wC.length === 1 ? "W" : "E", oth = one === "W" ? "E" : "W"; return ltFill("splitSingle", { "יחיד": HE[one], "קלף": "ה-" + cardB(H[one].split(".")[k] + key), "שני": HE[oth], "קלפים": b(H[oth]) }); }
      return ltFill("splitBoth", { "מושב_א": HE.W, "קלפים_א": b(H.W), "מושב_ב": HE.E, "קלפים_ב": b(H.E) });
    };
    var openLines = made ? [ltFill("madeOpen", v), byText ? ltFill("byLine", { "פירוט": byText }) : ""] : [ltFill("downOpen", v)];
    if (deal.topic === "establish") {
      var thSeat = thr && H.W.split(".")[SUIT_ORDER.indexOf(thr)].length >= H.E.split(".")[SUIT_ORDER.indexOf(thr)].length ? "W" : "E";
      var nsThrH = thr ? (H.N.split(".")[SUIT_ORDER.indexOf(thr)] + H.S.split(".")[SUIT_ORDER.indexOf(thr)]).split("").filter(function (r) { return "AKQ".indexOf(r) >= 0; }) : [];
      nsThrH.sort(function (a, b) { return "AKQ".indexOf(a) - "AKQ".indexOf(b); });
      var stopTxt = nsThrH.length ? "כש" + nsThrH.map(function (r, i) { return (i && i === nsThrH.length - 1 ? "וה-" : "ה-") + "<bdi>" + r + "</bdi>"; }).join(", ").replace(/, וה-/, " וה-") : "כשעוד";
      if (!nsThrH.length) stopTxt = "כשעוד היו לנו עוצרים";
      var gaveRounds = []; inKey.forEach(function (t, i) { if (!isNS(t.winner) && !(trump && t.cards[t.winner][1] === trump && t.led !== trump)) gaveRounds.push(i + 1); });
      var how = [ltFill("holdings", v), splitLine(), ltFill(gaveRounds.length ? "raiseGive" : "raiseNoGive", { "סיבובי_ויתור": ordRounds(gaveRounds), "סיבובים": v["סיבובים"], "סדרה": sym }), ltFill("raiseGot", v)];
      if (made) {
        out.push(openLines.join("<br>"));
        out.push(B(ltFill("raiseHow", v)) + "<br>" + how.join("<br>"));
        if (trump) out.push(B(ltFill("trumpWhy", v)) + "<br>" + ltFill("trumpWhyText", v));
        else if (thr) out.push(B(ltFill(first >= 0 && first + 1 <= 3 ? "raiseWhyEarly" : "raiseWhy", v)) + "<br>" +
          ltFill("raiseWhyText", { "מאיים": HE[thSeat], "מספר_איום": "<bdi>" + H[thSeat].split(".")[SUIT_ORDER.indexOf(thr)].length + "</bdi>", "איום": tsym, "סדרה": sym, "כשעוצרים": stopTxt }).replace("כשעוד היו לנו עוצרים ב" + tsym + " עדיין שימשו לנו עוצרים", "כשעוד היו לנו עוצרים ב" + tsym));
      } else {
        var F = [];
        if (trump) {
          if (ruffs) F.push(ltFill("trumpRuffed", { "חיתוכים": cntHe(ruffs) }));
          if (deal.trumpLose != null && ew[trump] - ruffs > deal.trumpLose) F.push(ltFill("trumpLost", { "הגנה_בשליט": bCnt(ew[trump] - ruffs), "אפשר_בשליט": bCnt(deal.trumpLose) }) + (deal.trumpHow ? "<br>" + deal.trumpHow : ""));
        }
        if (first < 0) F.push(ltFill("raiseNever", v)); else if (first + 1 > 3) F.push(ltFill("raiseLate", v));
        if (best && ns[key] < best.by[key]) F.push(ltFill("raiseLess", v));
        if (thr && !trump && ew[thr] >= 2) F.push(ltFill("raiseThreat", { "מאיים": HE[thSeat], "איום": tsym, "הגנה_באיום": bCnt(ew[thr]) }));
        var dl = defLine(thr && !trump && ew[thr] >= 2 ? [thr] : []); if (dl) F.push(dl);
        out.push(openLines.join("<br>"));
        out.push(B(ltFill("failTitle", v)) + "<br>" + F.join("<br>"));
        var give = Math.max(0, rounds - (best ? 0 : 0)), gv = gaveRoundsBest(deal, best);
        var X = [ltFill(trump ? "trumpFix" : "raiseFix", v)];
        if (deal.trumpHow) X.push(deal.trumpHow);
        if (gv) X.push(ltFill("raiseFixGive", { "ויתורים": gv === 1 ? "לקיחה אחת" : "<bdi>" + gv + "</bdi> לקיחות", "סיבובים": v["סיבובים"], "סדרה": sym }));
        if (bestLine) X.push(bestLine);
        out.push(B(ltFill("fixTitle", v)) + "<br>" + X.join("<br>"));
      }
    } else if (/^unblock/.test(deal.topic)) {
      var LH = lN >= lS ? "N" : "S", SH = LH === "N" ? "S" : "N";
      var w = { "סדרה": sym, "מספר_קצרה": "<bdi>" + Math.min(lN, lS) + "</bdi>", "מ_קצרה": SH === "S" ? "מהיד" : "מהדומם", "ל_ארוכה": LH === "N" ? "לדומם" : "ליד",
        "מ_ארוכה": LH === "N" ? "מהדומם" : "מהיד", "קצרה_שם": SH === "S" ? "יד" : "דומם", "ארוכה_שם": LH === "N" ? "דומם" : "יד",
        "אנחנו_בסדרה": v["אנחנו_בסדרה"], "לקחנו_בסדרה": v["לקחנו_בסדרה"], "אפשר_בסדרה": v["אפשר_בסדרה"] };
      var howB = [ltFill("holdings", v), ltFill(SH === "S" ? "blockShortHand" : "blockShortDummy", w),
        ltFill(deal.topic === "unblock-overtake" ? "blockPlayOvertake" : deal.topic === "unblock-missing-ace" ? "blockPlayAce" : "blockPlayShort", w), ltFill("blockEnd", w)];
      if (made) { out.push([ltFill("blockMade", w), byText ? ltFill("byLine", { "פירוט": byText }) : ""].join("<br>")); out.push(B(ltFill("blockHow", v)) + "<br>" + (deal.own && deal.expl ? deal.expl : howB.join("<br>"))); }
      else {
        var G = [];
        if (best && ns[key] < best.by[key]) { G.push(ltFill("blockBlocked", w)); var lastK = inKey.filter(function (t) { return isNS(t.winner); }).pop(); if (lastK && lastK.winner === SH) G.push(ltFill("blockStuck", w)); }
        var dl2 = defLine([]); if (dl2) G.push(dl2);
        out.push(openLines.join("<br>")); out.push(B(ltFill("failTitle", v)) + "<br>" + G.join("<br>"));
        out.push(B(ltFill("fixTitle", v)) + "<br>" + howB.slice(1).concat(bestLine ? [bestLine] : []).join("<br>"));
      }
    } else if (deal.topic === "holdup") {
      var info = holdupInfo(deal), L = info.L, ls = info.sym;
      var inL = hist.filter(function (t) { return t.led === L; }), ducks = 0, took = false;
      for (var i = 0; i < inL.length; i++) { if (isNS(inL[i].winner)) { took = true; break; } ducks++; }
      var eLen = ranksOf(H.E, L).length, timesR = function (n) { return n === 1 ? "בסיבוב הראשון" : n === 2 ? "בשני הסיבובים הראשונים" : n === 3 ? "בשלושת הסיבובים הראשונים" : "ב-<bdi>" + n + "</bdi> הסיבובים הראשונים"; };
      var ORDM = ["", "הראשון", "השני", "השלישי", "הרביעי", "החמישי"], ordM = function (n) { return ORDM[n] || "ה-<bdi>" + n + "</bdi>"; };
      var h = { "ס": ls, "מספר": "<bdi>" + info.ours + "</bdi>", "כלל": "<bdi>" + info.rule + "</bdi>", "סיבובים_ראשונים": timesR(info.rule), "סיבוב_זכייה": ordM(info.rule + 1),
        "פעמים": timesHe(ducks), "סיבוב_שלנו": ordM(ducks + 1), "הגנה_בס": bCnt(ew[L]) };
      var ruleLines = [ltFill("holdRule", h), ltFill(info.rule === 0 ? "holdNone" : (made && took && ducks === info.rule ? "holdDid" : "holdShould"), h)];
      if (info.rule > 0 && eLen === info.rule + 1) ruleLines.push(ltFill("holdEast", h));
      if (made) { out.push(openLines.join("<br>")); out.push(B(ltFill(took && ducks === info.rule ? "holdWhy" : "holdWhyNot", h)) + "<br>" + ruleLines.join("<br>")); }
      else {
        var K = [];
        if (took) K.push(ltFill(ducks ? "holdWeDid" : "holdWeDidNone", h));
        if (took && ducks < info.rule && eLen - ducks - 1 > 0) K.push(ltFill("holdEarly", { "נשארו": eLen - ducks - 1 === 1 ? "קלף אחד" : "<bdi>" + (eLen - ducks - 1) + "</bdi> קלפים", "ס": ls }));
        if (ew[L]) K.push(ltFill("holdTook", h));
        var dl3 = defLine([L]); if (dl3) K.push(ew[L] ? dl3.replace("ההגנה זכתה ב", "ההגנה זכתה גם ב") : dl3);
        out.push(openLines.join("<br>")); out.push(B(ltFill("failTitle", v)) + "<br>" + K.join("<br>"));
        var fixRule = [ltFill("holdRule", h), ltFill(info.rule === 0 ? "holdNone" : "holdShould", h)]; if (info.rule > 0 && eLen === info.rule + 1) fixRule.push(ltFill("holdEast", h));
        out.push(B(ltFill("fixTitle", v)) + "<br>" + fixRule.concat(bestLine ? [bestLine] : []).join("<br>"));
      }
    } else return "";
    return out.filter(Boolean).map(function (p) { return '<div style="margin-top:10px;">' + p.replace(/(<br>)+$/, "") + "</div>"; }).join("");
  }
  function gaveRoundsBest(deal, best) {   // כמה לקיחות ההגנה לוקחת בסדרת הלוח במשחק המיטבי
    if (!best) return 0;
    var k = SUIT_ORDER.indexOf(deal.key), longLen = Math.max(deal.hands.N.split(".")[k].length, deal.hands.S.split(".")[k].length);
    return Math.max(0, longLen - best.by[deal.key]);
  }

  function explainSuit(deal, st) {
    if (deal.topic === "holdup") return explainHoldup(deal, st);
    var key = deal.key, sym = "<bdi>" + SYM[key] + "</bdi>", h = honorLists(deal, key), L = [];
    var inKey = st.hist.filter(function (t) { return t.led === key; });
    var nsKey = inKey.filter(function (t) { return t.winner === "N" || t.winner === "S"; }).length, ewKey = inKey.length - nsKey;
    var firstNs = inKey.filter(function (t) { return t.order[0] === "N" || t.order[0] === "S"; })[0];
    var idx = firstNs ? st.hist.indexOf(firstNs) + 1 : 0;
    var ke = ranksOf(deal.hands.E, key).length, kw = ranksOf(deal.hands.W, key).length;
    var split = "<bdi>" + Math.max(ke, kw) + "-" + Math.min(ke, kw) + "</bdi>";
    var top = h.missing.filter(function (x) { return x === "A" || x === "K" || x === "Q"; });
    if (/^unblock/.test(deal.topic)) {
      var x = shortLong(deal, key), lost = top.length, can = x.longLen - lost;
      L.push("בסדרת " + sym + " היו לנו <bdi>" + x.longLen + "</bdi> קלפים ביד הארוכה" + (lost ? ", ונתנו להגנה את ה-<bdi>" + top.join("</bdi> וה-<bdi>") + "</bdi>" : "") + ". אפשר היה לקחת בסדרה " + cntHe(can) + ".");
      if (!inKey.length) L.push("לא שיחקנו בסדרה. כדי שהסדרה לא תיחסם, משחקים קודם את הקלפים הגבוהים מהיד הקצרה.");
      else {
        L.push("לקחנו בסדרה " + cntHe(nsKey) + ".");
        L.push(nsKey >= can ? "הסדרה לא נחסמה. שיחקנו קודם את הקלפים הגבוהים מהיד הקצרה, וגמרנו ביד הארוכה."
          : "הסדרה נחסמה. הלקיחה בסדרה נגמרה ביד הקצרה, ולא הגענו לקלפים שנשארו ביד הארוכה.");
      }
    } else if (deal.topic === "establish") {
      L.push("בסדרת " + sym + " היו לנו <bdi>" + h.len + "</bdi> קלפים, וליריבים <bdi>" + (13 - h.len) + "</bdi>. הקלפים שלהם התחלקו " + split + ".");
      L.push("אחרי <bdi>" + Math.max(ke, kw) + "</bdi> סיבובים נגמרו ליריבים הקלפים בסדרה, ומאז כל קלף נמוך שלנו בסדרה הוא לקיחה.");
      L.push((nsKey ? "לקחנו בסדרה " + cntHe(nsKey) : "לא לקחנו בסדרה לקיחות") + ", " + (st.won.NS - nsKey ? "ובשאר הסדרות " + cntHe(st.won.NS - nsKey) : "ובשאר הסדרות לא לקחנו לקיחות") + ".");
      if (nsKey > h.run.length) L.push("הקלפים הגבוהים לקחו את הלקיחות הראשונות. אחר כך נגמרו להגנה הקלפים בסדרה, והקלפים הנמוכים שלנו הפכו ללקיחות.");
      else if (nsKey > 0) L.push("הקלפים הגבוהים לקחו את הלקיחות שלהם, והקלפים הנמוכים לא הפכו ללקיחות.");
    } else {
      var give = deal.give || top.length;
      L.push("בסדרת " + sym + (top.length > 1 ? " חסרים לנו ה-<bdi>" + top.join("</bdi> וה-<bdi>") + "</bdi>" : " חסר לנו ה-<bdi>" + top.join("") + "</bdi>") + ". בסדרה הזו צריך לתת ליריבים " + cntHe(give) + ".");
      L.push("ההגנה " + (ewKey ? "לקחה בסדרה " + cntHe(ewKey) : "לא לקחה בסדרה לקיחות") + ", ואנחנו " + (nsKey ? "לקחנו " + cntHe(nsKey) : "לא לקחנו לקיחות") + ".");
      if (idx) L.push("התחלנו לשחק בסדרה בלקיחה <bdi>" + idx + "</bdi>.<br>בפיתוח סדרה מתחילים לשחק בה מוקדם. " +
        (idx <= 3 ? "התחלנו מוקדם, וזה נכון." : "התחלנו מאוחר, ובזמן הזה ההגנה עלולה לבסס את הסדרה שלה."));
      else L.push("לא שיחקנו בסדרה בכלל. בפיתוח סדרה מתחילים לשחק בה מוקדם.");
    }
    var out = '<div style="margin-top:10px;"><b>הסבר</b><br>' + L.join("<br>") + "</div>";
    var n = st.won.NS, need = deal.needed;
    if (n < need) {
      var M = ["היינו צריכים <bdi>" + need + "</bdi> לקיחות ולקחנו רק <bdi>" + n + "</bdi>."];
      if (isTrumpDeal(deal)) {   // 20.11.2026: בחוזה שליט מפרטים איפה ההגנה לקחה את הלקיחות שלה
        var tr = deal.contract[1], c = { trump: 0, ruff: 0, key: 0, other: 0 };
        st.hist.forEach(function (t) {
          if (t.winner === "N" || t.winner === "S") return;
          if (t.led === tr) c.trump++;
          else if (BT.suitOf(t.cards[t.winner]) === tr) c.ruff++;
          else if (t.led === key) c.key++;
          else c.other++;
        });
        var tsym = "<bdi>" + SYM[tr] + "</bdi>";
        if (c.ruff) M.push("ההגנה חתכה " + cntHe(c.ruff) + ". זה קורה כשלא מושכים קודם את השליטים של היריבים.");
        if (deal.trumpLose != null && c.trump > deal.trumpLose)
          M.push("בשליט " + tsym + " ההגנה לקחה " + cntHe(c.trump) + ", ועם משחק נכון היא לוקחת " + (deal.trumpLose ? "רק " + cntHe(deal.trumpLose) : "אף לקיחה") + "." + (deal.trumpHow ? "<br>" + deal.trumpHow : ""));
        else if (c.trump) M.push("בשליט " + tsym + " ההגנה לקחה " + cntHe(c.trump) + ", ואת זה אי אפשר היה למנוע.");
        if (c.key) M.push("בסדרת " + sym + " ההגנה לקחה " + cntHe(c.key) + ".");
        if (c.other) M.push("בשאר הסדרות ההגנה לקחה " + cntHe(c.other) + ".");
      } else {
        var ewOut = st.won.EW - ewKey;
        M.push(ewOut ? "ההגנה לקחה " + cntHe(ewOut) + " בסדרות האחרות." : "ההגנה לא לקחה לקיחות בסדרות האחרות.");
      }
      M.push((need - n === 1 ? "חסרה לנו לקיחה אחת" : "חסרות לנו " + cntHe(need - n)) + ", ולכן החוזה נפל.");
      out += '<div style="margin-top:10px;"><b>למה החוזה נפל?</b><br>' + M.join("<br>") + "</div>";
      if (deal.fix) out += '<div style="margin-top:10px;"><b>איך לא נופלים</b><br>' + deal.fix.replace(/«סדרה»/g, "<bdi>" + SYM[deal.key] + "</bdi>") + "</div>";   // 18.11.2026: ויתור על הלקיחה הראשונה, כשאין כניסה אחרת
    }
    return out;
  }

  function explainBoard(deal, st) {
    var adv = finesseAdvice(deal)[0];
    if (!adv) return "";
    var f = adv.suit, type = adv.types[0], leadFrom = adv.from, forkSeat = leadFrom === "N" ? "S" : "N";
    var k = SUIT_ORDER.indexOf(f);
    var miss = type === 3 ? "Q" : "K";   // הקלף הגבוה שחסר לנו (בסוג 3 חסרה ה-Q)
    var kSeat = deal.hands.E.split(".")[k].indexOf(miss) >= 0 ? "E" : "W";
    var second = leadFrom === "N" ? "E" : "W";   // המגן שמשחק אחרי היד שמובילים ממנה, לפני היד עם המזלג
    var good = kSeat === second;
    var inSuit = st.hist.filter(function (t) { return t.led === f; });
    var tricks = inSuit.filter(function (t) { return t.winner === "N" || t.winner === "S"; }).length;
    var first = inSuit.filter(function (t) { return t.order[0] === "N" || t.order[0] === "S"; })[0];   // ההובלה הראשונה שלנו בסדרה
    var did = !!first && first.order[0] === leadFrom;   // הובילו את הסדרה מהיד הנכונה
    var sym = "<bdi>" + SYM[f] + "</bdi>";
    var fork = "<bdi>" + FORK_LABEL[type] + "</bdi>";
    var what = type === 6
      ? "מובילים את ה-<bdi>Q</bdi> מ" + HE_SEAT[leadFrom] + ", היד עם <bdi>Q-J-T-9</bdi>"
      : "הובלה של קלף קטן מ" + HE_SEAT[leadFrom] + " לכיוון " + fork + " ב" + HE_SEAT[forkSeat];
    var did1 = type === 6
      ? "הובלנו את ה-<bdi>Q</bdi> מ" + HE_SEAT[leadFrom] + ", היד עם <bdi>Q-J-T-9</bdi>"
      : "הובלנו קלף קטן מ" + HE_SEAT[leadFrom] + " לכיוון " + fork + " ב" + HE_SEAT[forkSeat];
    var l1 = !first ? "בסדרת " + sym + " לא שיחקנו בכלל. העקיפה היא " + what + "."
      : did ? "בסדרת " + sym + " עקפנו נכון. " + did1 + "."
      : "בסדרת " + sym + " הובלנו מ" + HE_SEAT[first.order[0]] + ", ולכן לא עקפנו. העקיפה היא " + what + ".";
    var l2 = "ה-<bdi>" + miss + "</bdi> היה אצל " + HE_SEAT[kSeat] + ", שמשחק " + (good ? "לפני" : "אחרי") + " " + HE_SEAT[forkSeat] + " (היד עם " + fork + "). " +
      (good ? (did ? "לכן העקיפה הצליחה." : "אילו עקפנו, העקיפה הייתה מצליחה.") : (did ? "לכן העקיפה נכשלה." : "אילו עקפנו, העקיפה הייתה נכשלת."));
    var who = HE_SEAT[kSeat];
    var l3 = good
      ? (type === 2 ? "אם " + who + " משחק את ה-<bdi>K</bdi> מיד, שמים קלף קטן, וה-<bdi>A</bdi> וה-<bdi>Q</bdi> לוקחים את הלקיחות הבאות."
        : type === 3 ? "אם " + who + " משחק את ה-<bdi>Q</bdi> מיד, לוקחים אותה ב-<bdi>K</bdi>."
        : "אם " + who + " משחק את ה-<bdi>K</bdi> מיד, לוקחים אותו ב-<bdi>A</bdi>" + (type === 1 ? ", וה-<bdi>Q</bdi> שלנו גבוה." : "."))
      : (did ? "" : "אין דרך לדעת איפה ה-<bdi>" + miss + "</bdi>. הסיכוי שהוא אצל היריב הנכון הוא <bdi>50</bdi> אחוז.");
    return '<div style="margin-top:10px;"><b>הסבר</b><br>' + [l1, l2, l3].filter(Boolean).join("<br>").replace(/\. (?=\S)/g, ".<br>") + "</div>" +
      whyFailed(deal, st, { did: did, good: good, miss: miss, kSeat: kSeat, forkCard: type === 6 ? null : (type === 3 || type === 5 ? "J" : "Q"), tricks: tricks });
  }

  // הקלפים הגבוהים החסרים עוברים למגן השני: כל מגן מחליף את k הקלפים הגבוהים שלו בסדרה עם k הקלפים הגבוהים של השני,
  // כש-k הוא מספר הקלפים הגבוהים (A עד T) שבידי המגן שיש לו יותר מהם.
  var RK = "AKQJT98765432";
  // בכל פעם שלוח נפתח הסדרות מוחלפות באקראי: ספייד עם הרט ו/או דיימונד עם קלב (מייג'ור נשאר מייג'ור). המשחק זהה, והתמונה שונה
  function permuteSuits(deal) {
    if (deal.fixed) return deal;   // לוח שהמורה מתקן: בלי החלפת סדרות
    if (!window.PERMUTE_SUITS) return deal;   // 13.11.2026: בלי החלפה אקראית, כדי שכולם (מורה, תלמיד, שופט) יראו את אותו לוח. להחזיר: window.PERMUTE_SUITS = true
    var a = Math.random() < 0.5, b = Math.random() < 0.5;
    if (/^[0-9][SHDC]$/.test(deal.contract || "")) a = false;   // חוזה שליט: ♥4 נשאר ♥4 ו-♠4 נשאר ♠4 (שם הלשונית)
    if (!a && !b) return deal;
    var map = { S: a ? "H" : "S", H: a ? "S" : "H", D: b ? "C" : "D", C: b ? "D" : "C" };
    var d = {}; for (var key in deal) d[key] = deal[key];
    d.hands = {};
    ["N", "E", "S", "W"].forEach(function (seat) {
      var parts = deal.hands[seat].split("."), out = [];
      SUIT_ORDER.forEach(function (suit, k) { out[SUIT_ORDER.indexOf(map[suit])] = parts[k]; });
      d.hands[seat] = out.join(".");
    });
    var lead = deal.lead.split(":"), r = lead[1];
    d.lead = lead[0] + ":" + r[0] + map[r[1]];
    if (deal.finesse) d.finesse = map[deal.finesse];
    if (deal.key) d.key = map[deal.key];
    if (deal.threat) d.threat = map[deal.threat];
    var cm = /^([0-9])([SHDC])$/.exec(deal.contract || "");
    if (cm) d.contract = cm[1] + map[cm[2]];
    return d;
  }
  function flipDeal(deal) {
    var k = SUIT_ORDER.indexOf(deal.finesse);
    var part = function (seat) { return deal.hands[seat].split(".")[k].split(""); };
    var byRank = function (a, b) { return RK.indexOf(a) - RK.indexOf(b); };
    var e = part("E").sort(byRank), w = part("W").sort(byRank);
    var high = function (h) { return h.filter(function (c) { return "AKQJT".indexOf(c) >= 0; }).length; };
    var n = Math.min(Math.max(high(e), high(w)), e.length, w.length);
    var newE = w.slice(0, n).concat(e.slice(n)), newW = e.slice(0, n).concat(w.slice(n));
    var join = function (seat, cards) {
      var parts = deal.hands[seat].split(".");
      parts[k] = cards.sort(byRank).join("");
      return parts.join(".");
    };
    var d = {}; for (var key in deal) d[key] = deal[key];
    d.hands = { N: deal.hands.N, S: deal.hands.S, E: join("E", newE), W: join("W", newW) };
    return d;
  }

  // מחזיר [{suit, types, from}]: from = היד שממנה מובילים (לכיוון המזלג)
  function finesseAdvice(deal) {
    return finesseSuits(deal).map(function (r) {
      var n = ranksOf(deal.hands.N, r.suit), s = ranksOf(deal.hands.S, r.suit);
      return { suit: r.suit, types: r.types, from: finesseTypesFor(n, s, "N").length ? "S" : "N" };
    });
  }

  // לשימוש הבודקים (tools/check-boards.mjs): מה הכלל מחליט שכדאי לעקוף ואיך
  Practice.rules = {
    flipDeal: flipDeal,
    permuteSuits: permuteSuits,
    safeBySuit: safeBySuit,
    finesseTypesFor: finesseTypesFor,
    finesseAdvice: finesseAdvice,
    explainBoard: explainBoard,
    explainTrump: explainTrump,
    explainHoldup: explainHoldup,
    explainTricks: explainTricks,
    suitReason: suitReason,
    explainDevelop: explainDevelop,
    explainLesson: explainLesson,
    tricksBySuit: tricksBySuit
  };
  window.BridgePractice = Practice;
})();
