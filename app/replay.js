// מצב הסבר: מנגן תסריט של משחק שלם, מסגרת אחרי מסגרת. בכל מסגרת יוצאים קלף או שניים לשולחן.
// מסגרת: { text: "הסבר", plays: ["W:JH", "N:3H"], hl: ["KS"] }   (מושב:דרגה+סדרה)
(function () {
  var BT = window.BridgeTable;
  var STEP_MS = 650;      // המתנה בין קלף לקלף בתוך מסגרת
  var AUTO_MS = 1800;     // המתנה בין מסגרות בניגון אוטומטי

  var RANKS = "AKQJT98765432";
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function dateStamp() { var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; }; return p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear(); }

  function Replay(root, deal, frames, onEnd, key, pageBase) {
    this.pageBase = pageBase;
    this.root = root;
    this.origDeal = deal; this.origFrames = frames;
    this.deal = copy(deal);
    this.frames = copy(frames);
    this.key = "bridge-replay:" + (key || "x");
    this.edit = false; this.sel = null;
    try {   // שינויים שנשמרו בדפדפן
      var sv = JSON.parse(localStorage.getItem(this.key) || "null");
      if (sv && sv.plays && sv.plays.length === this.frames.length) {
        if (sv.hands) this.deal.hands = sv.hands;
        if (sv.intro != null) this.deal.intro = sv.intro;
        for (var q = 0; q < this.frames.length; q++) {
          if (sv.texts && sv.texts[q] != null) this.frames[q].text = sv.texts[q];
          this.frames[q].plays = sv.plays[q];
        }
      }
    } catch (e) {}
    this.onEnd = onEnd;
    this.idx = -1;          // מסגרת אחרונה שהוצגה
    this.busy = false;
    this.auto = false;
    this.timers = [];
    root.innerHTML =
      '<div class="replay-layout"><div class="tbl"></div>' +
      '<ol class="steps" aria-live="polite"></ol></div>' +
      '<div class="ctrl">' +
      '<button type="button" data-a="restart" title="מההתחלה">&#8634;</button>' +
      '<button type="button" data-a="back">&#9654; הקודם</button>' +
      '<button type="button" data-a="next" class="primary">הבא &#9664;</button>' +
      '<button type="button" data-a="auto">הפעל לבד</button>' +
      '<button type="button" data-a="edit">עריכה</button>' +
      '<button type="button" data-a="export">הורד קובץ</button>' +
      '<button type="button" data-a="reset" style="display:none;">אפס שינויים</button>' +
      '</div><div class="sd-hint" style="display:none;">עריכה: כותבים ישר בתיבות ההסבר. להחלפת קלפים בין ידיים לוחצים על קלף ואז על הקלף שמחליפים איתו. המשחק לא רץ בזמן עריכה.</div>' +
      '<div class="rp-warn" style="display:none; color:#b91c1c; margin-top:8px;"></div><div class="prog"></div>';
    this.table = new BT.Table(root.querySelector(".tbl"), this.deal);
    var self = this;
    root.querySelector(".ctrl").addEventListener("click", function (e) {
      var a = e.target.getAttribute && e.target.getAttribute("data-a");
      if (!a) return;
      if (a === "next") { self.stopAuto(); self.next(); }
      else if (a === "back") { self.stopAuto(); self.back(); }
      else if (a === "restart") { self.stopAuto(); self.goTo(-1); }
      else if (a === "auto") { self.toggleAuto(); }
      else if (a === "edit") { self.toggleEdit(); }
      else if (a === "export") { self.exportFile(); }
      else if (a === "reset") { self.reset(); }
    });
    root.querySelector(".tbl").addEventListener("click", function (e) { if (self.edit) self.onPick(e); else { self.stopAuto(); self.next(); } });   // לחיצה על השולחן: הסיבוב הבא
    // לחיצה על הסבר ברשימה: הלוח עובר למצב של ההסבר הזה (לא בעריכה)
    root.querySelector(".steps").addEventListener("click", function (e) {
      if (self.edit) return;
      var li = e.target.closest ? e.target.closest("li") : null; if (!li) return;
      self.stopAuto(); self.goTo(Number(li.getAttribute("data-i")));
    });
    // גלילה של הרשימה: הלוח עוקב אחרי ההסבר שבראש הרשימה (איציק, 14.11.2026)
    var scEl = root.querySelector(".steps"), scT = null;
    scEl.addEventListener("scroll", function () {
      if (self.edit || Date.now() < (self.lockUntil || 0)) return;
      clearTimeout(scT);
      scT = setTimeout(function () {
        var top = scEl.getBoundingClientRect().top, pick = null;
        Array.prototype.some.call(scEl.children, function (li) { if (li.getBoundingClientRect().bottom > top + 24) { pick = li; return true; } return false; });
        if (!pick) return;
        var k = Number(pick.getAttribute("data-i"));
        if (k !== self.idx) { self.stopAuto(); self.fromScroll = true; self.goTo(k); self.fromScroll = false; }
      }, 120);
    });
    root.querySelector(".steps").addEventListener("input", function (e) {
      if (!self.edit) return;
      var li = e.target.closest ? e.target.closest("li") : null; if (!li) return;
      var i = Number(li.getAttribute("data-i"));
      if (i < 0) self.deal.intro = li.innerHTML; else self.frames[i].text = li.innerHTML;
      self.save();
    });
    this.goTo(-1);
  }

  // ---------- עריכה: טקסט והחלפת קלפים בין ידיים ----------
  Replay.prototype.save = function () {
    try {
      localStorage.setItem(this.key, JSON.stringify({
        hands: this.deal.hands, intro: this.deal.intro,
        texts: this.frames.map(function (f) { return f.text; }),
        plays: this.frames.map(function (f) { return f.plays || []; })
      }));
    } catch (e) {}
  };

  Replay.prototype.reset = function () {
    if (!window.confirm("לאפס את כל השינויים במשחק?")) return;
    try { localStorage.removeItem(this.key); } catch (e) {}
    this.deal.hands = copy(this.origDeal.hands); this.deal.intro = this.origDeal.intro;
    this.frames = copy(this.origFrames);
    this.sel = null; this.root.querySelector(".steps").innerHTML = "";
    this.goTo(-1);
  };

  Replay.prototype.exportFile = function () {
    var data = JSON.stringify({ hands: this.deal.hands, intro: this.deal.intro, frames: this.frames }, null, 1);
    var name = "משחק הסבר " + dateStamp() + ".json";
    // קודם שמירה ישר לתיקיית הפרויקט (tools/serve.mjs). בלי השרת: הורדה רגילה.
    fetch("/save?name=" + encodeURIComponent(name), { method: "POST", body: data }).then(function (r) {
      if (!r.ok) throw new Error("save");
      window.alert("נשמר בתיקיית הפרויקט: " + name);
    }).catch(function () {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
    });
  };

  // האם התסריט חוקי עם הידיים הנוכחיות: מחזיר null או הודעת שגיאה
  Replay.prototype.problem = function () {
    try {
      var st = BT.newState(this.deal);
      for (var f = 0; f < this.frames.length; f++) {
        var pl = this.frames[f].plays || [];
        for (var k = 0; k < pl.length; k++) { var q = pl[k].split(":"); BT.play(st, q[0], q[1]); }
      }
      return null;
    } catch (err) { return "שלב " + (f + 1) + ": " + err.message; }
  };

  Replay.prototype.toggleEdit = function () {
    if (this.edit) {
      var pr = this.problem();
      if (pr) { this.warn("התסריט לא חוקי עם החלוקה החדשה (" + pr + "). מחליפים קלף אחר או מחזירים."); return; }
    }
    this.stopAuto();
    this.edit = !this.edit; this.sel = null;
    var c = this.root.querySelector(".ctrl"), on = this.edit;
    c.querySelector('[data-a="edit"]').textContent = on ? "סיום עריכה" : "עריכה";
    c.querySelector('[data-a="reset"]').style.display = on ? "" : "none";
    this.root.querySelector(".sd-hint").style.display = on ? "" : "none";
    if (on) this.deal.hide = []; else this.deal.hide = this.origDeal.hide;
    Array.prototype.forEach.call(this.root.querySelectorAll(".steps li"), function (li) { li.contentEditable = on ? "true" : "false"; });
    this.warn("");
    this.goTo(-1);
  };

  Replay.prototype.warn = function (t) {
    var w = this.root.querySelector(".rp-warn"); w.textContent = t; w.style.display = t ? "" : "none";
  };

  Replay.prototype.onPick = function (e) {
    var el = e.target.closest ? e.target.closest(".rank-btn") : null; if (!el) return;
    var panel = el.closest(".seat-panel"), seat = panel && panel.getAttribute("data-seat"), c = el.getAttribute("data-c");
    if (!seat) return;
    var s = this.sel;
    if (!s || s.seat === seat) { this.sel = { seat: seat, card: c }; this.refresh(); return; }
    this.swap(s.seat, s.card, seat, c);
    this.sel = null; this.refresh();
  };

  Replay.prototype.refresh = function () {
    this.table.st = this.stateAt(-1);
    this.table.st.hl = this.sel ? [this.sel.card] : [];
    this.table.render();
  };

  Replay.prototype.swap = function (sa, ca, sb, cb) {
    var hands = {}, deal = this.deal;
    BT.SEATS.forEach(function (s) { hands[s] = BT.parseHand(deal.hands[s]); });
    hands[sa][hands[sa].indexOf(ca)] = cb;
    hands[sb][hands[sb].indexOf(cb)] = ca;
    var owner = {};
    var pack = function (cards) {
      return BT.SUITS.map(function (su) {
        return cards.filter(function (x) { return x[1] === su; }).map(function (x) { return x[0]; })
          .sort(function (a, b) { return RANKS.indexOf(a) - RANKS.indexOf(b); }).join("");
      }).join(".");
    };
    BT.SEATS.forEach(function (s) { deal.hands[s] = pack(hands[s]); hands[s].forEach(function (x) { owner[x] = s; }); });
    // הקלפים ששוחקו עוברים למושב החדש שלהם
    this.frames.forEach(function (f) {
      f.plays = (f.plays || []).map(function (p) { var q = p.split(":"); return owner[q[1]] + ":" + q[1]; });
    });
    this.save();
    var pr = this.problem();
    this.warn(pr ? "אזהרה: התסריט לא חוקי עם החלוקה הזאת (" + pr + ")." : "");
  };

  Replay.prototype.clearTimers = function () {
    this.timers.forEach(clearTimeout); this.timers = [];
  };

  // בונה את המצב אחרי מסגרת i, בלי אנימציה
  Replay.prototype.stateAt = function (i) {
    var st = BT.newState(this.deal);
    for (var f = 0; f <= i; f++) {
      var fr = this.frames[f];
      (fr.plays || []).forEach(function (p) { var q = p.split(":"); BT.play(st, q[0], q[1]); });
      st.hl = fr.hl || [];
    }
    return st;
  };

  Replay.prototype.showText = function (i) {
    // כל ההסברים כתובים לצד הלוח, וההסבר הנוכחי מובלט
    var list = this.root.querySelector(".steps");
    if (!list.children.length) {
      var items = [];
      if (this.deal.intro) items.push('<li data-i="-1">' + this.deal.intro + "</li>");
      this.frames.forEach(function (f, k) { items.push('<li data-i="' + k + '">' + (f.text || "") + "</li>"); });
      list.innerHTML = items.join("");
      if (this.edit) Array.prototype.forEach.call(list.children, function (li) { li.contentEditable = "true"; });
    }
    var cur = null;
    Array.prototype.forEach.call(list.children, function (li) {
      var on = Number(li.getAttribute("data-i")) === i;
      li.classList.toggle("on", on);
      if (on) cur = li;
    });
    // ההסבר הנוכחי תמיד בראש הרשימה, כדי שההסבר שרואים יתאים ללוח (איציק, 14.11.2026)
    var edit = this.edit, me = this, toTop = function () { if (cur && !edit) { me.lockUntil = Date.now() + 300; list.scrollTop += cur.getBoundingClientRect().top - list.getBoundingClientRect().top - 6; } };
    if (!this.fromScroll) { toTop(); setTimeout(toTop, 350); }   // fromScroll: גלילה ביד, לא מזיזים את הרשימה
    this.root.querySelector(".prog").innerHTML = ((!this.edit && i < this.frames.length - 1) ? "לוחצים על השולחן או על \"הבא\" כדי לשחק את הסיבוב הבא." : "");
    if (this.pageBase != null && window.setPageNo) {
      // מסגרות extra: מספר העמוד האחרון הרגיל ואות (9A, 9B...), כך שמספרי שאר העמודים נשארים
      var reg = 0, ex = 0, k;
      for (k = 0; k <= Math.max(i, 0); k++) { if (this.frames[k] && this.frames[k].extra) ex++; else { reg++; ex = 0; } }
      window.setPageNo(this.pageBase + reg + (ex ? String.fromCharCode(64 + ex) : ""));
    }
    var c = this.root.querySelector(".ctrl");
    c.querySelector('[data-a="back"]').disabled = i < 0;
    c.querySelector('[data-a="next"]').disabled = i >= this.frames.length - 1;
  };

  Replay.prototype.goTo = function (i) {
    this.clearTimers();
    this.busy = false;
    this.idx = i;
    this.table.st = this.stateAt(i);
    this.table.reveal = false;
    this.table.render();
    this.endView(i);
    this.showText(i);
  };

  // מסגרת סיכום בלי קלפים אחרי שכל הקלפים שוחקו: הלקיחה האחרונה יורדת והידיים על השולחן (21.11.2026)
  Replay.prototype.endView = function (i) {
    if (i > 0 && !(this.frames[i].plays || []).length) this.table.showEnd();
  };

  Replay.prototype.back = function () { if (!this.edit && this.idx >= 0) this.goTo(this.idx - 1); };

  Replay.prototype.next = function () {
    if (this.edit) return;
    if (this.busy || this.idx >= this.frames.length - 1) { return; }
    var self = this, i = this.idx + 1, fr = this.frames[i];
    var plays = fr.plays || [];
    this.busy = true;
    this.idx = i;
    this.showText(i);
    var st = this.table.st;
    st.hl = [];
    var k = 0;
    function one() {
      if (k >= plays.length) {
        st.hl = fr.hl || [];
        self.table.render();
        self.busy = false;
        if (i >= self.frames.length - 1) { self.stopAuto(); if (self.onEnd) self.onEnd(); }
        else if (self.auto) { self.timers.push(setTimeout(function () { self.next(); }, AUTO_MS)); }
        return;
      }
      var q = plays[k++].split(":");
      BT.play(st, q[0], q[1]);
      self.table.render(q[0]);
      self.timers.push(setTimeout(one, STEP_MS));
    }
    if (!plays.length) { st.hl = fr.hl || []; this.table.render(); this.endView(i); this.busy = false; if (i >= this.frames.length - 1) { this.stopAuto(); if (this.onEnd) this.onEnd(); } else if (this.auto) this.timers.push(setTimeout(function () { self.next(); }, AUTO_MS)); }
    else one();
  };

  Replay.prototype.stopAuto = function () {
    this.auto = false;
    var b = this.root.querySelector('[data-a="auto"]');
    if (b) b.textContent = "הפעל לבד";
  };

  Replay.prototype.toggleAuto = function () {
    var b = this.root.querySelector('[data-a="auto"]');
    if (this.auto) { this.stopAuto(); return; }
    this.auto = true; b.textContent = "עצור";
    if (this.idx >= this.frames.length - 1) this.goTo(-1);
    if (!this.busy) this.next();
  };

  window.BridgeReplay = Replay;
})();
