/* בחירת צבע רקע: נשמר בדפדפן (localStorage), חל על כל הדפים */
(function () {
  // מצב מורה: נפתח פעם אחת עם ?edit=1 ונשמר בדפדפן. ?edit=0 מחזיר לתצוגת תלמיד (28.11.2026)
  try {
    var qe = location.search.match(/[?&]edit=([01])/);
    if (qe) localStorage.setItem("teacher", qe[1]);
    if (localStorage.getItem("teacher") === "1") document.documentElement.classList.add("teacher");
  } catch (e) {}
  var KEY = "pageBg", DEF = "#7d68b8";
  var SW = ["#7d68b8", "#3b2d62", "#a591d6", "#b9a8e3", "#5b86c9", "#4f9a8a", "#2f7a52", "#d98a8a", "#d9a441", "#8a8f99", "#e9e4f5", "#fffdf8"];
  function lum(h) {
    var r = parseInt(h.substr(1, 2), 16), g = parseInt(h.substr(3, 2), 16), b = parseInt(h.substr(5, 2), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  function mix(h, t, k) {
    var o = [1, 3, 5].map(function (i) { var v = parseInt(h.substr(i, 2), 16); return Math.round(v + (t - v) * k); });
    return "#" + o.map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join("");
  }
  function apply(c) {
    var d = document.documentElement, light = lum(c) > 0.62;
    d.style.setProperty("--page-bg", c);
    d.classList.toggle("light-bg", light);
    // כפתורים תמיד בולטים מהרקע: על רקע כהה בהירים ממנו, על רקע בהיר כהים ממנו
    d.style.setProperty("--btn-bg", light ? mix(c, 0, 0.55) : mix(c, 255, 0.45));
    d.style.setProperty("--btn-bd", light ? mix(c, 0, 0.7) : mix(c, 255, 0.33));
    d.style.setProperty("--btn-on", light ? mix(c, 0, 0.7) : mix(c, 255, 0.33));
    d.style.setProperty("--btn-ink", light ? "#ffffff" : "#1a1440");
  }
  function load() { try { return localStorage.getItem(KEY) || DEF; } catch (e) { return DEF; } }
  function save(c) { try { localStorage.setItem(KEY, c); } catch (e) {} }
  apply(load());
  document.addEventListener("DOMContentLoaded", function () {
    var box = document.createElement("div");
    box.id = "themeBox";
    box.innerHTML = '<button type="button" id="themeBtn">צבע רקע</button><div id="themePanel" hidden></div>';
    document.body.appendChild(box);
    if (!document.getElementById("tzctl")) box.style.bottom = "12px";
    var panel = box.querySelector("#themePanel"), cur = load();
    panel.innerHTML = SW.map(function (c) { return '<button type="button" class="sw" data-c="' + c + '" style="background:' + c + '" aria-label="' + c + '"></button>'; }).join("") +
      '<label class="own">צבע אחר <input type="color" id="themeOwn" value="' + cur + '"></label>' +
      '<button type="button" id="themeReset">חזרה לברירת מחדל</button>';
    box.querySelector("#themeBtn").onclick = function () { panel.hidden = !panel.hidden; };
    panel.onclick = function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var c = b.id === "themeReset" ? DEF : b.getAttribute("data-c");
      if (c) { apply(c); save(c); panel.querySelector("#themeOwn").value = c; }
    };
    panel.querySelector("#themeOwn").oninput = function () { apply(this.value); save(this.value); };
  });
})();
