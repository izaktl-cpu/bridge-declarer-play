// הסבר לתלמיד: שקופיות עם ארבע ידיים על שולחן ירוק, סדרה מתחת לסדרה, וקלפים שיוצאים אחד אחרי השני.
// שקופית: { text, suit:"C", hands:{N:"K32",E:"QJT94",S:"87",W:"A65"}, plays:["S:7","W:5","N:K","E:4"], hl:["K"] }
// hands: יד של סדרה אחת (עם suit) או יד מלאה "ספייד.הרט.דיימונט.קלב". קלף = דרגה בלבד (T=10).
// מצב עריכה (כפתור "עריכה"): כותבים ישר בתיבת הטקסט, ומזיזים קלף בלחיצה עליו ואז על היד שאליה מעבירים.
// השינויים נשמרים בדפדפן (localStorage) ואפשר להוריד אותם כקובץ.
(function () {
  var SYM = { S: "&#9824;", H: "&#9829;", D: "&#9830;", C: "&#9827;" };
  var STEP_MS = 650;
  var RANKS = "AKQJT98765432";
  var SEATS = ["N", "E", "S", "W"];

  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function sorted(s) { return (typeof s === "string" ? s.split("") : s).slice().sort(function (a, b) { return RANKS.indexOf(a) - RANKS.indexOf(b); }); }
  function fullHand(h, suit) {
    if (h.indexOf(".") >= 0) return h.split(".");
    var out = ["", "", "", ""]; out["SHDC".indexOf(suit)] = h; return out;
  }
  function dateStamp() { var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; }; return p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear(); }

  function Slides(root, slides, key, onEnd, pageBase, start) {
    this.onEnd = onEnd; this.pageBase = pageBase;
    this.root = root; this.orig = slides; this.key = "bridge-slides:" + (key || "x");
    this.slides = copy(slides); this.idx = 0; this.timers = []; this.edit = false; this.sel = null;
    try {
      var saved = JSON.parse(localStorage.getItem(this.key) || "null");
      if (saved && saved.length === this.slides.length) {
        for (var i = 0; i < saved.length; i++) {
          // base: נוסח השיעור בזמן השמירה. אם השיעור עודכן מאז (base שונה מהנוסח היום), הנוסח החדש של השיעור גובר על העריכה הישנה
          var stale = saved[i].base !== slides[i].text;   // שמירה בלי base (ישנה) נחשבת מיושנת: נוסח השיעור גובר, ועריכות של איציק נכנסות לשיעור דרך "הורד קובץ"
          if (saved[i].text != null && !stale) this.slides[i].text = saved[i].text;
          // ידיים שמורות מתקבלות רק אם בכל יד מלאה יש 13 קלפים (אחרת מצב עריכה ישן שבור)
          var sh = saved[i].hands, okH = !!sh;
          if (sh) ["N", "E", "S", "W"].forEach(function (k) { if (sh[k] && sh[k].indexOf(".") >= 0 && sh[k].replace(/\./g, "").length !== 13) okH = false; });
          // ידיים שמורות גוברות רק אם נשמרו על אותו נוסח שיעור (baseHands). שיעור שעודכן מאז, או שמירה בלי baseHands: הידיים של השיעור גוברות (איציק, 14.11.2026: הסבר לא התאים ללוח)
          var staleH = saved[i].baseHands !== JSON.stringify(slides[i].hands);
          if (okH && !staleH) this.slides[i].hands = sh;
        }
      }
    } catch (e) {}
    root.innerHTML =
      '<div class="replay-layout"><div class="sd-wrap"></div><ol class="steps" aria-live="polite"></ol></div>' +
      '<div class="sd-hint" style="display:none;">עריכה: כותבים בתיבת הטקסט. להזזת קלף לוחצים עליו ואז על היד שאליה להעביר.</div>' +
      '<div class="ctrl">' +
      '<button type="button" data-a="back">&#9654; הקודם</button>' +
      '<button type="button" data-a="next" class="primary">הבא &#9664;</button>' +
      '<button type="button" data-a="edit">עריכה</button>' +
      '<button type="button" data-a="export">הורד קובץ</button>' +
      '<button type="button" data-a="reset" style="display:none;">אפס שינויים</button>' +
      '</div><div class="prog"></div>';
    // מסגרת ההסברים באותו גובה כמו השולחן (במסך צר הם בעמודה, ואז גובה רגיל)
    var wrapEl = root.querySelector(".sd-wrap"), stepsEl = root.querySelector(".steps");
    var syncH = function () {
      if (window.innerWidth <= 640) { stepsEl.style.height = ""; stepsEl.style.maxHeight = ""; stepsEl.style.marginTop = ""; return; }
      var h = wrapEl.getBoundingClientRect().height;
      if (h > 0) { stepsEl.style.marginTop = "0"; stepsEl.style.maxHeight = "none"; stepsEl.style.height = h + "px"; }
    };
    if (window.ResizeObserver) new ResizeObserver(syncH).observe(wrapEl);
    window.addEventListener("resize", syncH);
    this.syncH = syncH;
    var self = this;
    root.querySelector(".ctrl").addEventListener("click", function (e) {
      var a = e.target.getAttribute && e.target.getAttribute("data-a");
      if (a === "next") { if (self.resume()) return; if (self.idx === self.slides.length - 1) { if (!self.edit && self.onEnd) self.onEnd(); } else self.go(self.idx + 1, true); }
      else if (a === "back") self.go(self.idx - 1, false);
      else if (a === "edit") self.toggleEdit();
      else if (a === "export") self.exportFile();
      else if (a === "reset") self.reset();
    });
    root.querySelector(".steps").addEventListener("input", function (e) {
      if (!self.edit) return;
      var li = e.target.closest ? e.target.closest("li") : null; if (!li) return;
      self.slides[Number(li.getAttribute("data-i"))].text = li.innerHTML; self.save();
    });
    // לחיצה על הסבר ברשימה: הלוח עובר לעמוד של ההסבר הזה (לא בעריכה, שם לוחצים כדי לכתוב)
    root.querySelector(".steps").addEventListener("click", function (e) {
      if (self.edit) return;
      var li = e.target.closest ? e.target.closest("li") : null; if (!li) return;
      self.go(Number(li.getAttribute("data-i")), false);
    });
    // גלילה של הרשימה: הלוח עוקב. ההסבר שבראש הרשימה הוא ההסבר שהלוח מציג, כך שאי אפשר לקרוא הסבר אחד מול לוח אחר (איציק, 14.11.2026)
    var scEl = root.querySelector(".steps"), scT = null;
    scEl.addEventListener("scroll", function () {
      if (self.edit || Date.now() < (self.lockUntil || 0)) return;
      clearTimeout(scT);
      scT = setTimeout(function () {
        var top = scEl.getBoundingClientRect().top, pick = null;
        Array.prototype.some.call(scEl.children, function (li) { if (li.getBoundingClientRect().bottom > top + 24) { pick = li; return true; } return false; });
        if (!pick) return;
        var k = Number(pick.getAttribute("data-i"));
        if (k !== self.idx) { self.fromScroll = true; self.go(k, false); self.fromScroll = false; }
      }, 120);
    });
    root.querySelector(".sd-wrap").addEventListener("click", function (e) { if (self.edit) self.onPick(e); else self.resume(); });
    this.go(start || 0, false);
    if (window.requestAnimationFrame) requestAnimationFrame(syncH);
    setTimeout(syncH, 300);
  }

  Slides.prototype.clearTimers = function () { this.timers.forEach(clearTimeout); this.timers = []; };

  Slides.prototype.save = function () {
    try {
      var orig = this.orig;
      localStorage.setItem(this.key, JSON.stringify(this.slides.map(function (s, i) { return { text: s.text, hands: s.hands, base: orig[i].text, baseHands: JSON.stringify(orig[i].hands) }; })));
    } catch (e) {}
  };

  Slides.prototype.reset = function () {
    if (!window.confirm("לאפס את כל השינויים בהסברים?")) return;
    try { localStorage.removeItem(this.key); } catch (e) {}
    this.slides = copy(this.orig); this.sel = null; this.root.querySelector(".steps").innerHTML = ""; this.go(this.idx, false);
  };

  Slides.prototype.exportFile = function () {
    var data = JSON.stringify(this.meta ? { meta: this.meta, slides: this.slides } : this.slides, null, 1);
    var name = (this.exportPrefix || "הסברים") + " " + dateStamp() + ".json";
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

  Slides.prototype.toggleEdit = function () {
    this.edit = !this.edit; this.sel = null;
    var c = this.root.querySelector(".ctrl");
    c.querySelector('[data-a="edit"]').textContent = this.edit ? "סיום עריכה" : "עריכה";
    c.querySelector('[data-a="reset"]').style.display = this.edit ? "" : "none";
    this.root.querySelector(".sd-hint").style.display = this.edit ? "" : "none";
    this.go(this.idx, false);
  };

  // בחירת קלף ואז יד יעד: הקלף עובר ליד שלוחצים עליה (על קלף שלה או על המושב)
  Slides.prototype.onPick = function (e) {
    var sl = this.slides[this.idx]; if (!sl.hands) return;
    var cardEl = e.target.closest ? e.target.closest(".rank-btn") : null;
    var panel = e.target.closest ? e.target.closest(".seat-panel") : null;
    var seat = panel && panel.getAttribute("data-seat"); if (!seat) return;
    var pi = "SHDC".indexOf(sl.suit);
    if (!this.sel || (this.sel.seat === seat && cardEl)) {
      if (cardEl) this.sel = { seat: seat, card: cardEl.getAttribute("data-c") };
      this.draw(sl, 0); return;
    }
    var s = this.sel; this.sel = null;
    if (seat !== s.seat) {
      var row = "SHDC".indexOf(s.card[1]), rank = s.card[0];
      var from = fullHand(sl.hands[s.seat], sl.suit), dest = fullHand(sl.hands[seat], sl.suit);
      from[row] = from[row].replace(rank, "");
      dest[row] = sorted(dest[row] + rank).join("");
      // לחיצה על קלף של יד אחרת: מחליפים בין שני הקלפים (שתי הידיים נשארות באותו מספר קלפים)
      if (cardEl) {
        var c2 = cardEl.getAttribute("data-c"), row2 = "SHDC".indexOf(c2[1]), rank2 = c2[0];
        dest[row2] = dest[row2].replace(rank2, "");
        from[row2] = sorted(from[row2] + rank2).join("");
      }
      var single = sl.hands[s.seat].indexOf(".") < 0;
      var pack = function (rows) { return single ? rows[pi] : rows.join("."); };
      sl.hands[s.seat] = pack(from); sl.hands[seat] = pack(dest);
      this.save();
    }
    this.draw(sl, 0);
  };

  // מצב התצוגה אחרי k קלפים מהשקופית: אותו שולחן כמו במשחק ובתרגול (BridgeTable), עם הקלפים של הסדרה בלבד
  Slides.prototype.draw = function (sl, k, animate) {
    var wrap = this.root.querySelector(".sd-wrap"), BT = window.BridgeTable;
    if (!sl.hands) { wrap.innerHTML = ""; this.table = null; return; }   // שקופית בלי קלפים: בלי לוח בכלל
    var hands = {};
    SEATS.forEach(function (s) { hands[s] = fullHand((sl.hands || {})[s] || "", sl.suit || "S").map(function (r) { return sorted(r).join(""); }).join("."); });
    var deal = { plain: true, contract: "", declarer: "S", hide: [], hands: hands };
    this.table = new BT.Table(wrap, deal);
    var st = BT.newState(deal), plays = sl.hands ? (sl.plays || []) : [], last = null;
    for (var i = 0; i < k; i++) {
      var q = plays[i].split(":"), card = q[1] + sl.suit;
      if (st.hands[q[0]].indexOf(card) < 0) continue;   // קלף שהוזז: מדלגים
      BT.play(st, q[0], card); last = q[0];
    }
    var hl = (sl.hl || []).map(function (r) { return r.length > 1 ? r : r + sl.suit; });   // "A" = דרגה בסדרת השקופית, "AS" = קלף מלא
    st.hl = this.edit ? (this.sel ? [this.sel.card] : []) : (k >= plays.length || !plays.length ? hl : []);
    this.table.st = st;
    this.table.render(animate && last ? last : undefined);
    // בעריכה: כמה קלפים בכל יד (צריך 13)
    if (this.edit && sl.hands.N && sl.hands.N.indexOf(".") >= 0) {
      var NM = { N: "צפון", E: "מזרח", S: "דרום", W: "מערב" };
      this.root.querySelector(".prog").innerHTML = (this.progBase || "") + " · " + ["N", "E", "S", "W"].map(function (k) { return NM[k] + " <bdi>" + (sl.hands[k] || "").replace(/\./g, "").length + "</bdi>"; }).join(" · ");
    }
  };

  Slides.prototype.go = function (i, animate) {
    if (i < 0 || i >= this.slides.length) return;
    var changed = this.idx !== i;
    this.clearTimers(); this.idx = i; this.sel = null; this.paused = null;
    var sl = this.slides[i], self = this, n = (sl.plays || []).length;
    // כל ההסברים בצד הלוח, במסגרת אחת. ההסבר הנוכחי מובלט
    var list = this.root.querySelector(".steps");
    if (!list.children.length) {
      list.innerHTML = this.slides.map(function (x, k) { return '<li data-i="' + k + '">' + (x.text || "") + "</li>"; }).join("");
    }
    var edit = this.edit, cur = null;
    Array.prototype.forEach.call(list.children, function (li) {
      var on = Number(li.getAttribute("data-i")) === i;
      li.classList.toggle("on", on); li.contentEditable = edit ? "true" : "false";
      if (on) cur = li;
    });
    this.root.querySelector(".prog").innerHTML = "<bdi>" + (i + 1) + "</bdi> מתוך <bdi>" + this.slides.length + "</bdi>" + " · <span class=\"wait-msg\">הלקיחה נגמרה. לוחצים להמשך</span>";
    if (this.pageBase != null && window.setPageNo) window.setPageNo(this.pageBase + i + 1);
    this.progBase = this.root.querySelector(".prog").innerHTML;
    if (this.syncH) this.syncH();
    // ההסבר הנוכחי תמיד בראש הרשימה, כדי שההסבר שרואים יתאים ללוח (איציק, 14.11.2026). אחרי syncH, שמשנה את גובה הרשימה
    // fromScroll: איציק גלל בעצמו והלוח עוקב אחריו, אז לא מזיזים לו את הרשימה
    var toTop = function () { if (cur && !edit) { self.lockUntil = Date.now() + 300; list.scrollTop += cur.getBoundingClientRect().top - list.getBoundingClientRect().top - 6; } };
    if (!this.fromScroll) { toTop(); this.timers.push(setTimeout(toTop, 350)); }
    var c = this.root.querySelector(".ctrl");
    c.querySelector('[data-a="back"]').disabled = i === 0;
    c.querySelector('[data-a="next"]').disabled = i === this.slides.length - 1 && (this.edit || !this.onEnd);
    if (changed && !this.edit) { var sw = this.root.querySelector(".sd-wrap"); if (sw) { sw.classList.remove("slide-in"); void sw.offsetWidth; sw.classList.add("slide-in"); } }   // מעבר בין שקופיות (28.11.2026)
    if (this.edit) { this.draw(sl, 0); return; }
    if (!animate || !n) { this.draw(sl, n); return; }
    // כל לקיחה (4 קלפים) מתנגנת לבד ונעצרת. ללקיחה הבאה לוחצים "הבא" או על השולחן
    var k = 0;
    this.paused = null;
    this.draw(sl, 0);
    var run = function () {
      self.paused = null;
      (function step() {
        k++; self.draw(sl, k, true);
        if (k >= n) { self.root.querySelector(".prog").classList.remove("wait"); return; }
        if (k % 4 === 0) { self.paused = run; self.root.querySelector(".prog").classList.add("wait"); return; }
        self.timers.push(setTimeout(step, STEP_MS));
      })();
    };
    this.root.querySelector(".prog").classList.remove("wait");
    run();
  };
  Slides.prototype.resume = function () {
    if (!this.paused) return false;
    this.root.querySelector(".prog").classList.remove("wait");
    this.paused(); return true;
  };

  window.BridgeSlides = Slides;
})();
