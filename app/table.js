// שולחן ברידג': מצב המשחק, חוקי לקיחה (NT), וציור. משמש גם להסבר מונפש וגם לתרגול.
// המראה (שולחן ירוק, לוחות סגולים, קלפים סגורים) לקוח מ-D:\bridge-beginner-play\beginner-play.html.
(function () {
  var SEATS = ["N", "E", "S", "W"];
  var SUITS = ["S", "H", "D", "C"];            // סדר פנימי (כמו בשורות היד בכתיבה: ספייד.הרט.דיימונט.קלב)
  var HAND_ORDER = ["S", "H", "C", "D"];       // סדר התצוגה: צבעים מתחלפים
  var SYM = { S: "\u2660", H: "\u2665", D: "\u2666", C: "\u2663" };
  var RANK_ORDER = "23456789TJQKA";
  var SEAT_NAME = { N: "צפון", E: "מזרח", S: "דרום", W: "מערב" };

  function rankVal(c) { return RANK_ORDER.indexOf(c[0]); }
  function suitOf(c) { return c[1]; }
  function rankText(c) { return c[0]; }
  function side(seat) { return seat === "N" || seat === "S" ? "NS" : "EW"; }
  function nextSeat(seat) { return SEATS[(SEATS.indexOf(seat) + 1) % 4]; }
  function isRed(c) { return suitOf(c) === "H" || suitOf(c) === "D"; }

  // "7642.A63.K85.A62" -> ["7S","6S","4S","2S","AH",...]  (דרגה ואז סדרה)
  function parseHand(str) {
    var out = [];
    str.split(".").forEach(function (part, i) {
      part.split("").forEach(function (r) { out.push(r + SUITS[i]); });
    });
    return out;
  }

  function newState(deal) {
    var hands = {};
    SEATS.forEach(function (s) { hands[s] = parseHand(deal.hands[s]); });
    var cm = /^[0-9]([SHDC])$/.exec(deal.contract || "");
    return { trump: cm ? cm[1] : null, hands: hands, table: {}, order: [], led: null, won: { NS: 0, EW: 0 }, winner: null, hl: [], hist: [] };
  }

  function clearTrick(st) {
    st.table = {}; st.order = []; st.led = null; st.winner = null;
  }

  function legal(st, seat, card) {
    if (st.order.length === 4) return true;
    var hand = st.hands[seat];
    if (hand.indexOf(card) < 0) return false;
    if (st.led && suitOf(card) !== st.led) {
      for (var i = 0; i < hand.length; i++) if (suitOf(hand[i]) === st.led) return false;
    }
    return true;
  }

  function play(st, seat, card) {
    if (st.order.length === 4) clearTrick(st);
    var hand = st.hands[seat];
    var i = hand.indexOf(card);
    if (i < 0) throw new Error(seat + " does not hold " + card);
    if (st.led && suitOf(card) !== st.led) {
      for (var j = 0; j < hand.length; j++) {
        if (suitOf(hand[j]) === st.led) throw new Error(seat + " must follow suit with " + card);
      }
    }
    hand.splice(i, 1);
    st.table[seat] = card;
    if (!st.order.length) st.led = suitOf(card);
    st.order.push(seat);
    if (st.order.length === 4) {
      var best = st.order[0];
      st.order.forEach(function (s) {
        var c = st.table[s];
        var b = st.table[best];
        if (st.trump && suitOf(c) === st.trump && suitOf(b) !== st.trump) best = s;
        else if (suitOf(c) === suitOf(b) && rankVal(c) > rankVal(b)) best = s;
      });
      st.winner = best;
      st.won[side(best)]++;
      st.hist.push({ led: st.led, winner: best, cards: Object.assign({}, st.table), order: st.order.slice() });
    }
    return st;
  }

  // ---------- ציור ----------
  function rankBtn(c, state, hl) {
    // state: "static" (הסבר), "can" (אפשר לשחק), "no" (אי אפשר)
    return '<button type="button" class="rank-btn' + (isRed(c) ? " red" : "") + (state === "static" ? " static" : "") + (hl ? " hl" : "") +
      '" data-c="' + c + '"' + (state === "can" || state === "static" ? "" : " disabled") + (state === "static" ? " tabindex=\"-1\"" : "") +
      '><span class="card-rank"><bdi>' + c[0] + '</bdi></span><span class="card-suit">' + SYM[suitOf(c)] + "</span></button>";
  }

  function Table(root, deal, mode) {
    this.root = root; this.deal = deal; this.mode = mode || "replay";
    this.playable = {}; this.turnSeat = null; this.anim = null;
    root.innerHTML =
      '<div class="tinfo-top"></div>' +
      '<div class="table">' +
      '<div class="seat-north seat-panel" data-seat="N"><div class="seat-title"></div><div class="hand-line"></div></div>' +
      '<div class="seat-west seat-panel" data-seat="W"><div class="seat-title"></div><div class="hand-line"></div></div>' +
      '<div class="compass"></div>' +
      '<div class="seat-east seat-panel" data-seat="E"><div class="seat-title"></div><div class="hand-line"></div></div>' +
      '<div class="seat-south seat-panel" data-seat="S"><div class="seat-title"></div><div class="hand-line"></div></div>' +
      '</div><div class="tinfo"></div>';
    this.st = newState(deal);
  }

  // סוף משחק (21.11.2026, איציק): הלקיחה האחרונה יורדת מהשולחן, וארבע הידיים כפי שחולקו מוצגות על השולחן
  Table.prototype.showEnd = function () {
    var st = this.st, left = 0;
    SEATS.forEach(function (s) { left += st.hands[s].length; });
    if (left > 0) return;   // באמצע המשחק לא נוגעים
    st.hands = newState(this.deal).hands; clearTrick(st); st.hl = [];
    this.anim = null; this.reveal = true; this.playable = {}; this.turnSeat = null;
    this.render();
  };

  Table.prototype.render = function (animateSeat) {
    var st = this.st, root = this.root, deal = this.deal, self = this;
    var hidden = this.reveal ? [] : (deal.hide || []);   // reveal: כפתור "הצג את כל הידיים" בתרגול
    var dummy = nextSeat(nextSeat(deal.declarer));
    if (animateSeat) this.anim = { seat: animateSeat, card: st.table[animateSeat], t: Date.now() };

    SEATS.forEach(function (s) {
      var panel = root.querySelector('.seat-panel[data-seat="' + s + '"]');
      var title = SEAT_NAME[s] + (deal.plain ? "" : s === deal.declarer ? " (כרוז)" : s === dummy ? " (דומם)" : "");
      panel.querySelector(".seat-title").textContent = title;
      panel.classList.toggle("turn", self.turnSeat === s);
      var h = st.hands[s].slice().sort(function (a, b) {
        var d = HAND_ORDER.indexOf(suitOf(a)) - HAND_ORDER.indexOf(suitOf(b));
        return d || rankVal(b) - rankVal(a);
      });
      var line = panel.querySelector(".hand-line");
      if (hidden.indexOf(s) >= 0) {
        line.innerHTML = h.map(function () { return '<div class="rank-back"></div>'; }).join("") +
          '<span class="hand-count"><bdi>' + h.length + "</bdi> קלפים</span>";
      } else {
        line.innerHTML = h.map(function (c) {
          var stt = (self.mode === "replay" || self.swap) ? "static" : ((self.playable[s] || []).indexOf(c) >= 0 ? "can" : "no");
          return rankBtn(c, stt, st.hl.indexOf(c) >= 0 || self.sel === c);
        }).join("");
      }
    });

    var area = root.querySelector(".compass");
    area.innerHTML = SEATS.map(function (s) {
      var c = st.table[s];
      if (!c) return '<div class="trick-t' + s.toLowerCase() + '"><div class="compass-letter">' + s + "</div></div>";
      var cls = "card-btn" + (isRed(c) ? " red" : "") + (st.hl.indexOf(c) >= 0 ? " hl" : "") + (st.order.length === 4 && st.winner === s ? " win" : "");
      var style = "";
      if (self.anim && self.anim.seat === s && self.anim.card === c) {
        var el = Date.now() - self.anim.t;
        if (el < 450) { cls += " enter from" + s; style = ' style="animation-delay:-' + el + 'ms"'; }
      }
      return '<div class="trick-t' + s.toLowerCase() + '"><div class="' + cls + '"' + style + "><bdi>" + SYM[suitOf(c)] + rankText(c) + "</bdi></div></div>";
    }).join("");

    var needed = deal.needed || 9;
    if (deal.plain) { root.querySelector(".tinfo-top").innerHTML = ""; root.querySelector(".tinfo").innerHTML = ""; return; }   // שקופיות הסבר: בלי חוזה וספירת לקיחות
    root.querySelector(".tinfo-top").innerHTML = "חוזה <bdi>" + deal.contract.replace(/^([0-9])([SHDC])$/, function (m, n, x) { return ({S:"♠",H:"♥",D:"♦",C:"♣"})[x] + n; }) + "</bdi> · כרוז " + SEAT_NAME[deal.declarer];
    // נוסח איציק 20.11.2026: "לקיחות שלנו 10. ההגנה לקחה 3. החוזה בוצע +1"
    var line = "לקיחות שלנו <bdi>" + st.won.NS + "</bdi>. ההגנה לקחה <bdi>" + st.won.EW + "</bdi>.";
    if (st.won.NS + st.won.EW === 13) {
      var diff = st.won.NS - needed;
      line += diff >= 0 ? " החוזה בוצע" + (diff ? " <bdi>+" + diff + "</bdi>" : "") + "." : " החוזה נפל <bdi>" + diff + "</bdi>.";
    }
    root.querySelector(".tinfo").innerHTML = line;
  };

  window.BridgeTable = {
    Table: Table, newState: newState, play: play, legal: legal, parseHand: parseHand,
    SEATS: SEATS, SUITS: SUITS, SYM: SYM, SEAT_NAME: SEAT_NAME, side: side, nextSeat: nextSeat,
    rankVal: rankVal, suitOf: suitOf, rankText: rankText
  };
})();
