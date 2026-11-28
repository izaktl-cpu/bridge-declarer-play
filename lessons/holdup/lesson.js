// שיעור 6: עיכוב לקיחה (חוק ה-7), חמישה קלפים בסדרת ההובלה אצלנו. נבנה 19.11.2026 עם tools/build-holdup-lesson.mjs.
// הלוחות נוצרו ב-tools/make-holdup-boards.mjs ונבחרו ב-tools/select-holdup.mjs (תמונות קלפים גבוהים שונות). בכל לוח: בלי עיכוב ועם עיכוב אחד החוזה נופל, ועיכוב פעמיים נותן 9 ומעלה.
// הטקסטים והמשחק לדוגמה נכתבו 19.11.2026 וטרם אושרו על ידי איציק.
(function () {
  // לוח: חוזה 3NT, דרום כרוז, מערב מוביל. topic: holdup, key: הסדרה שמפתחים, threat: סדרת ההובלה
  function deal(topic, key, threat, give, n, e, s, w, lead, expl) {
    var d = { contract: "3NT", declarer: "S", hide: ["E", "W"], lead: lead, needed: 9, topic: topic, key: key, threat: threat, hands: { N: n, E: e, S: s, W: w } };
    if (give) d.give = give;
    if (expl) d.expl = expl;
    return d;
  }

  var practice1 = [
    deal("holdup", "D", "H", 0, "654.64.AQJ73.AT5", "Q82.T53.K65.J963", "AKJ.A97.T94.K742", "T973.KQJ82.82.Q8", "W:KH"),
    deal("holdup", "C", "D", 0, "542.QJ4.84.KJ853", "QT86.T85.J53.AT4", "AKJ73.AK2.A72.Q7", "9.9763.KQT96.962", "W:KD"),
    deal("holdup", "C", "H", 0, "J6.72.T752.KJ875", "Q7432.T43.63.AQ6", "AK9.A85.AKQ9.T32", "T85.KQJ96.J84.94", "W:KH"),
    deal("holdup", "H", "S", 0, "74.74.K743.AQJT7", "JT8.AQT86.52.642", "A92.KJ3.A96.K853", "KQ653.952.QJT8.9", "W:KS"),
    deal("holdup", "S", "H", 0, "QT8.93.KJ732.A63", "K7.JT7.854.KT542", "A543.A65.AQ6.J97", "J962.KQ842.T9.Q8", "W:KH"),
    deal("holdup", "C", "S", 0, "65.Q7.J873.AQJT3", "J87.JT43.Q52.K87", "A92.AK96.A96.652", "KQT43.852.KT4.94", "W:KS"),
    deal("holdup", "C", "H", 0, "K72.63.K75.KQ976", "T9543.982.Q93.A8", "AQJ8.A74.AJ2.J43", "6.KQJT5.T864.T52", "W:KH"),
    deal("holdup", "D", "S", 0, "95.T32.K874.AK54", "JT8.J9864.A2.962", "A42.AQ7.QJT.QJT3", "KQ763.K5.9653.87", "W:KS"),
    deal("holdup", "C", "D", 0, "K63.K75.75.AJ763", "9754.QJ3.T92.KT9", "AQ8.A82.A43.Q842", "JT2.T964.KQJ86.5", "W:KD"),
    deal("holdup", "C", "S", 0, "53.AK2.AT52.JT86", "T87.8764.983.A52", "A62.QJT9.K76.KQ3", "KQJ94.53.QJ4.974", "W:KS"),
    deal("holdup", "S", "C", 0, "J73.J62.KQ953.73", "A5.QT95.8642.862", "KQT6.AK8.AJ7.A95", "9842.743.T.KQJT4", "W:KC"),
    deal("holdup", "H", "D", 0, "Q87.QJ6.65.AJ763", "J42.A72.972.QT92", "AK3.K8543.A84.K8", "T965.T9.KQJT3.54", "W:KD")
  ];
  practice1[3].removed = true;   // 19.11.2026: השופט סימן גבולי (הלקיחה התשיעית תלויה במיקום שני כבדים בהרט)

  var T1 = {"N":"AKT.873.97.KJ942","E":"Q874.J62.532.QT8","S":"532.AK5.A84.A753","W":"J96.QT94.KQJT6.6"};
  var explain1 = [
    { text: "בשיעור הזה לומדים עיכוב.<br>מערב מוביל <bdi>K</bdi> בדיימונד. בדיימונד יש לנו <bdi>A 8 4</bdi> ביד ו-<bdi>9 7</bdi> בדומם, <bdi>5</bdi> קלפים בשתי הידיים.<br>ליריבים <bdi>8</bdi> קלפים בדיימונד, <bdi>5</bdi> אצל מערב ושלושה אצל מזרח.<br>החוזה <bdi>3NT</bdi>, ואנחנו צריכים <bdi>9</bdi> לקיחות.",
      suit: "D", hands: T1, hl: ["9","7","A","8","4"] },
    { text: "את הלקיחות החסרות ניקח מקלב. בקלב יש לנו <bdi>9</bdi> קלפים. נצטרך לוותר על לקיחה אחת ל-<bdi>Q</bdi> של מזרח.<br>השאלה היא מה יקרה כשמזרח לוקח לקיחה.",
      suit: "C", hands: T1, hl: ["Q"] },
    { text: "אם ניקח את ה-<bdi>A</bdi> בדיימונד מיד, למערב נשארים בדיימונד <bdi>4</bdi> קלפים, ולמזרח נשארים <bdi>2</bdi> קלפים.<br>כשמזרח ייקח את ה-<bdi>Q</bdi> בקלב, הוא יחזיר דיימונד למערב, והסדרה של מערב תרוץ.<br>זה נותן לנו רק <bdi>8</bdi> לקיחות.",
      suit: "D", hands: T1, hl: ["A"], plays: ["W:K","N:7","E:3","S:A"] },
    { text: "במקום זאת מחזיקים את ה-<bdi>A</bdi> בדיימונד.<br>מערב מוביל <bdi>K</bdi>, מהדומם <bdi>7</bdi>, מזרח <bdi>3</bdi>, ומהיד <bdi>4</bdi>.<br>מערב לוקח.",
      suit: "D", hands: T1, hl: ["7","4"], plays: ["W:K","N:7","E:3","S:4"] },
    { text: "בסיבוב השני בדיימונד מערב מוביל <bdi>Q</bdi>, מהדומם <bdi>9</bdi>, מזרח <bdi>5</bdi>, ומהיד <bdi>8</bdi>.<br>מערב לוקח שוב.",
      suit: "D", hands: T1, hl: ["9","8"], plays: ["W:K","N:7","E:3","S:4","W:Q","N:9","E:5","S:8"] },
    { text: "בסיבוב השלישי בדיימונד מערב מוביל <bdi>J</bdi> ומזרח משחק <bdi>2</bdi>. בדומם כבר אין דיימונד, ולוקחים ב-<bdi>A</bdi> מהיד.<br>למזרח נגמרו הקלפים בדיימונד.",
      suit: "D", hands: T1, hl: ["A"], plays: ["W:K","N:7","E:3","S:4","W:Q","N:9","E:5","S:8","W:J","E:2","S:A"] },
    { text: "עכשיו מפתחים את הקלב. מזרח לוקח ב-<bdi>Q</bdi> בקלב, אבל אין לו דיימונד להחזיר למערב.<br>הקלפים של מערב בדיימונד תקועים, ואנחנו לוקחים <bdi>9</bdi> לקיחות.",
      suit: "C", hands: T1, hl: ["Q"] },
    { text: "זה חוק ה-<bdi>7</bdi>.<br>מחסירים מ-<bdi>7</bdi> את מספר הקלפים שלנו בסדרת ההובלה. כאן יש לנו <bdi>5</bdi> קלפים בדיימונד, ו-<bdi>7</bdi> פחות <bdi>5</bdi> זה <bdi>2</bdi>.<br>לכן מחזיקים את ה-<bdi>A</bdi> פעמיים ולוקחים בסיבוב השלישי.",
      suit: "D", hands: T1, hl: ["9","7","A","8","4"] },
    { text: "עם <bdi>6</bdi> קלפים מחזיקים פעם אחת, ועם <bdi>7</bdi> קלפים לא מחזיקים.<br>בלוחות האלה יש לנו <bdi>5</bdi> קלפים בסדרת ההובלה, ולכן מחזיקים פעמיים.",
      suit: "D", hands: T1, hl: ["9","7","A","8","4"] }
  ];

  var deal1 = { contract: "3NT", declarer: "S", hide: ["E", "W"], hands: {"N":"AKT.873.97.KJ942","E":"Q874.J62.532.QT8","S":"532.AK5.A84.A753","W":"J96.QT94.KQJT6.6"}, intro: "אנחנו הכרוז בדרום, החוזה <bdi>3NT</bdi>.<br>הדומם פתוח על השולחן, ורואים את הקלפים שלו.<br>לפני שמשחקים, מתכננים." };
  var frames1 = [
    {
      "text": "אנחנו הכרוז בדרום, החוזה <bdi>3NT</bdi>.<br>הדומם פתוח על השולחן, ורואים את הקלפים שלו.<br>לפני שמשחקים, מתכננים.",
      "plays": []
    },
    {
      "text": "מערב מוביל <bdi>&#9830;K</bdi> ולוקח.<br>מחזיקים את ה-<bdi>A</bdi> ולא לוקחים.",
      "plays": [
        "W:KD",
        "N:7D",
        "E:3D",
        "S:4D"
      ],
      "hl": []
    },
    {
      "text": "מערב מוביל <bdi>&#9830;Q</bdi> ולוקח.<br>מחזיקים שוב.",
      "plays": [
        "W:QD",
        "N:9D",
        "E:5D",
        "S:8D"
      ],
      "hl": []
    },
    {
      "text": "מערב מוביל <bdi>&#9830;J</bdi>.<br>לוקחים ב-<bdi>&#9830;A</bdi>.<br>למזרח נגמרו הקלפים בסדרה &#9830;.",
      "plays": [
        "W:JD",
        "N:3H",
        "E:2D",
        "S:AD"
      ],
      "hl": []
    },
    {
      "text": "מתחילים לפתח את הסדרה.<br>מובילים <bdi>&#9827;3</bdi> מהיד.<br>לוקחים ב-<bdi>&#9827;K</bdi> בדומם.",
      "plays": [
        "S:3C",
        "W:6C",
        "N:KC",
        "E:8C"
      ],
      "hl": []
    },
    {
      "text": "מובילים <bdi>&#9827;4</bdi> מהדומם.<br>לוקחים ב-<bdi>&#9827;A</bdi>.",
      "plays": [
        "N:4C",
        "E:TC",
        "S:AC",
        "W:4H"
      ],
      "hl": []
    },
    {
      "text": "מובילים <bdi>&#9827;7</bdi> מהיד.<br>מזרח לוקח ב-<bdi>&#9827;Q</bdi>.<br>זו לקיחה שוויתרנו עליה בסדרה.",
      "plays": [
        "S:7C",
        "W:6S",
        "N:JC",
        "E:QC"
      ],
      "hl": []
    },
    {
      "text": "מזרח מוביל <bdi>&#9829;2</bdi>.<br>לוקחים ב-<bdi>&#9829;A</bdi>.",
      "plays": [
        "E:2H",
        "S:AH",
        "W:TH",
        "N:8H"
      ],
      "hl": []
    },
    {
      "text": "מובילים <bdi>&#9827;5</bdi> מהיד.<br>לוקחים ב-<bdi>&#9827;9</bdi> בדומם.",
      "plays": [
        "S:5C",
        "W:9S",
        "N:9C",
        "E:4S"
      ],
      "hl": []
    },
    {
      "text": "מובילים <bdi>&#9827;2</bdi> מהדומם ולוקחים.",
      "plays": [
        "N:2C",
        "E:6H",
        "S:5S",
        "W:TD"
      ],
      "hl": []
    },
    {
      "text": "מובילים <bdi>&#9824;A</bdi> מהדומם ולוקחים.",
      "plays": [
        "N:AS",
        "E:8S",
        "S:3S",
        "W:JS"
      ],
      "hl": []
    },
    {
      "text": "מובילים <bdi>&#9824;K</bdi> מהדומם ולוקחים.",
      "plays": [
        "N:KS",
        "E:7S",
        "S:2S",
        "W:6D"
      ],
      "hl": []
    },
    {
      "text": "מובילים <bdi>&#9824;T</bdi> מהדומם.<br>מזרח לוקח ב-<bdi>&#9824;Q</bdi>.",
      "plays": [
        "N:TS",
        "E:QS",
        "S:5H",
        "W:9H"
      ],
      "hl": []
    },
    {
      "text": "מזרח מוביל <bdi>&#9829;J</bdi>.<br>לוקחים ב-<bdi>&#9829;K</bdi>.",
      "plays": [
        "E:JH",
        "S:KH",
        "W:QH",
        "N:7H"
      ],
      "hl": []
    },
    {
      "text": "סיימנו עם <bdi>9</bdi> לקיחות.<br>בסדרת <bdi>&#9827;</bdi> לקחנו <bdi>4</bdi> לקיחות, וההגנה לקחה לקיחה אחת.",
      "plays": [],
      "hl": []
    }
  ];

  window.LESSON = {
    id: "holdup",
    title: "עיכוב",
    groupNames: { explain: "עיכוב", practice: "תרגול עיכוב" },
    pageOrder: ["p1"],
    sections: [
      { id: "e-p1", legacy: "p1", group: "explain", label: "חמישה קלפים", title: "עיכוב: חוק ה-<bdi>7</bdi>", kind: "slides", slides: explain1 },
      { id: "a1", legacy: "p1", title: "משחק לדוגמה", kind: "replay", hidden: true, tabOf: 0, deal: deal1, frames: frames1,
        finale: { next: "p1", title: "סיימנו את הדוגמה", sub: "עכשיו תורך לשחק.", btn: "לתרגול" } },
      { id: "p1", legacy: "p1", group: "practice", label: "חמישה קלפים", title: "תרגול: עיכוב עם חמישה קלפים", kind: "practice", deals: practice1 }
    ]
  };
})();
// @best-start (tools/teach-best.mjs, לא לערוך ביד)
window.LESSON_BEST = window.LESSON_BEST || {};
Object.assign(window.LESSON_BEST, {"654.64.AQJ73.AT5|Q82.T53.K65.J963|AKJ.A97.T94.K742|T973.KQJ82.82.Q8|3NT|W:KH":{"by":{"S":3,"H":1,"D":4,"C":2},"total":10},"542.QJ4.84.KJ853|QT86.T85.J53.AT4|AKJ73.AK2.A72.Q7|9.9763.KQT96.962|3NT|W:KD":{"by":{"S":3,"H":2,"D":1,"C":4},"total":10},"J6.72.T752.KJ875|Q7432.T43.63.AQ6|AK9.A85.AKQ9.T32|T85.KQJ96.J84.94|3NT|W:KH":{"by":{"S":2,"H":1,"D":3,"C":3},"total":9},"QT8.93.KJ732.A63|K7.JT7.854.KT542|A543.A65.AQ6.J97|J962.KQ842.T9.Q8|3NT|W:KH":{"by":{"S":2,"H":1,"D":4,"C":2},"total":9},"65.Q7.J873.AQJT3|J87.JT43.Q52.K87|A92.AK96.A96.652|KQT43.852.KT4.94|3NT|W:KS":{"by":{"S":1,"H":4,"D":1,"C":3},"total":9},"K72.63.K75.KQ976|T9543.982.Q93.A8|AQJ8.A74.AJ2.J43|6.KQJT5.T864.T52|3NT|W:KH":{"by":{"S":3,"H":1,"D":2,"C":4},"total":10},"95.T32.K874.AK54|JT8.J9864.A2.962|A42.AQ7.QJT.QJT3|KQ763.K5.9653.87|3NT|W:KS":{"by":{"S":1,"H":2,"D":3,"C":3},"total":9},"K63.K75.75.AJ763|9754.QJ3.T92.KT9|AQ8.A82.A43.Q842|JT2.T964.KQJ86.5|3NT|W:KD":{"by":{"S":3,"H":2,"D":1,"C":4},"total":10},"53.AK2.AT52.JT86|T87.8764.983.A52|A62.QJT9.K76.KQ3|KQJ94.53.QJ4.974|3NT|W:KS":{"by":{"S":1,"H":3,"D":3,"C":3},"total":10},"J73.J62.KQ953.73|A5.QT95.8642.862|KQT6.AK8.AJ7.A95|9842.743.T.KQJT4|3NT|W:KC":{"by":{"S":3,"H":2,"D":4,"C":1},"total":10},"Q87.QJ6.65.AJ763|J42.A72.972.QT92|AK3.K8543.A84.K8|T965.T9.KQJT3.54|3NT|W:KD":{"by":{"S":3,"H":4,"D":1,"C":2},"total":10}});
// @best-end
