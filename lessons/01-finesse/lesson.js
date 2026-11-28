// שיעור 1: עקיפה. שני משחקים שלמים על אותן ידיים, מלך הספייד במקום אחר.
// ידיים נבדקו מול הפותר (tools/check-hand): המלך אצל מזרח: 9 לקיחות. המלך אצל מערב: 8 לקיחות. החוזה דורש 9.
// הידיים טרם אושרו על ידי איציק.
(function () {
  var N = "7642.A63.K85.A62";
  var S = "AQ5.K84.A93.K743";

  var dealWin = {
    contract: "3NT", declarer: "S", hide: ["E", "W"],
    hands: { N: N, S: S, E: "KT8.Q752.JT2.QJ9", W: "J93.JT9.Q764.T85" },
    intro: "אנחנו הכרוז בדרום, החוזה <bdi>3NT</bdi>.<br>הדומם פתוח.<br>לפני שאנחנו משחקים: אנחנו מתכננים."
  };
  var dealLose = {
    contract: "3NT", declarer: "S", hide: ["E", "W"],
    hands: { N: N, S: S, E: "JT8.Q752.JT2.QJ9", W: "K93.JT9.Q764.T85" },
    intro: "אותן ידיים, רק שה-<bdi>K</bdi> של הספייד עבר למערב. נשחק בדיוק אותו משחק."
  };

  // ההתחלה זהה בשני המשחקים: שתי לקיחות עד שמגיעים לעקיפה
  // leadOut: ההובלה (מערב J&#9829;) כבר על השולחן מתחילת התכנון
  function start(leadOut) {
    return [
      leadOut
        ? { text: "ההובלה היא <bdi>J</bdi>&#9829;. הדומם מניח <bdi>3</bdi>, מזרח <bdi>2</bdi>, ואנחנו לוקחים ב-<bdi>K</bdi>&#9829;.",
            plays: ["N:3H", "E:2H", "S:KH"] }
        : { text: "מערב מוביל <bdi>J</bdi>&#9829;. הדומם מניח <bdi>3</bdi>, מזרח <bdi>2</bdi>, ואנחנו לוקחים ב-<bdi>K</bdi>&#9829;.",
            plays: ["W:JH", "N:3H", "E:2H", "S:KH"] },
      { text: "כדי להוביל מהדומם צריך להגיע אליו. מובילים <bdi>3</bdi>&#9830; מהיד, ולוקחים בדומם ב-<bdi>K</bdi>&#9830;.",
        plays: ["S:3D", "W:4D", "N:KD", "E:2D"] },
      { text: "ההובלה עכשיו בדומם. מובילים קלף נמוך מהדומם בספייד לעבר ה-<bdi>A Q</bdi> שביד. זו העקיפה.",
        plays: ["N:2S"], hl: ["AS", "QS"] }
    ];
  }

  var plan = [
    { text: "כמה לקיחות יש לנו בכל סדרה?<br>ספייד: אחת, ה-<bdi>A</bdi>. הרט: שתיים. דיימונט: שתיים. קלב: שתיים.<br>ביחד שבע, והחוזה דורש תשע לקיחות.",
      plays: ["W:JH"],
      hl: ["AS", "AH", "KH", "AD", "KD", "AC", "KC"] },
    { text: "מהיכן נביא את הלקיחות הנוספות? בקלב יש לנו שבעה קלפים מול שישה של היריבים. אם הם מחולקים <bdi>3-3</bdi>, הקלף הרביעי יהיה שלנו.<br>ובספייד: עקיפה.",
      hl: ["AC", "6C", "2C", "KC", "7C", "4C", "3C", "QS"] }
  ];

  var framesWin = plan.concat(start(true)).concat([
    { text: "מזרח משחק לפני דרום בספייד. אם הוא משחק <bdi>K</bdi>, ניקח ב-<bdi>A</bdi> והמלך מפסיד. אם הוא משחק קלף נמוך, נשים את ה-<bdi>Q</bdi>.",
      plays: ["E:8S"], hl: ["QS"] },
    { text: "דרום מניח <bdi>Q</bdi> בספייד. מערב משחק אחרי דרום, ואין לו קלף גבוה מ-<bdi>Q</bdi>.",
      plays: ["S:QS", "W:3S"] },
    { text: "ה-<bdi>Q</bdi> לוקחת. העקיפה הצליחה, כי ה-<bdi>K</bdi> אצל מזרח, שמשחק לפני היד עם ה-<bdi>A Q</bdi>.",
      hl: ["QS"] },
    { text: "עכשיו ה-<bdi>A</bdi>. שתי לקיחות בספייד.",
      plays: ["S:AS", "W:9S", "N:4S", "E:TS"] },
    { text: "מובילים <bdi>4</bdi>&#9827; מהיד. ההגנה לוקחת.",
      plays: ["S:4C", "W:5C", "N:2C", "E:9C"] },
    { text: "מזרח מוביל <bdi>5</bdi>&#9829;. ההגנה לוקחת.",
      plays: ["E:5H", "S:4H", "W:TH", "N:6H"] },
    { text: "מערב מוביל <bdi>7</bdi>&#9830;. ההגנה לוקחת.",
      plays: ["W:7D", "N:5D", "E:JD", "S:9D"] },
    { text: "מזרח מוביל <bdi>7</bdi>&#9829;. הלקיחה שלנו.",
      plays: ["E:7H", "S:8H", "W:9H", "N:AH"] },
    { text: "מובילים <bdi>6</bdi>&#9827; מהדומם. הלקיחה שלנו.",
      plays: ["N:6C", "E:QC", "S:KC", "W:TC"] },
    { text: "מובילים <bdi>7</bdi>&#9827; מהיד. הלקיחה שלנו.",
      plays: ["S:7C", "W:8C", "N:AC", "E:JC"] },
    { text: "מובילים <bdi>8</bdi>&#9830; מהדומם. הלקיחה שלנו.",
      plays: ["N:8D", "E:TD", "S:AD", "W:6D"] },
    { text: "מובילים <bdi>3</bdi>&#9827; מהיד. הלקיחה שלנו.",
      plays: ["S:3C", "W:JS", "N:7S", "E:QH"] },
    { text: "מובילים <bdi>5</bdi>&#9824; מהיד. ההגנה לוקחת.",
      plays: ["S:5S", "W:QD", "N:6S", "E:KS"] },
    { text: "המשחק נגמר. לקחנו <bdi>9</bdi> לקיחות, והחוזה התקיים.", hl: [] },
    { text: "בלי עקיפה בספייד, אם היינו מורידים קודם את ה-<bdi>A</bdi>, ה-<bdi>K</bdi> של מזרח הייתה תופסת את ה-<bdi>Q</bdi>. בצורה ששיחקנו ה-<bdi>Q</bdi> לקחה.",
      hl: ["KS"] }
  ]);
  // מסגרות שנוספו אחרי שהמספור נקבע (13.11.2026): מקבלות מספר עמוד עם אות (9A, 9B...) והמספור של שאר העמודים לא משתנה
  framesWin.slice(9, 19).forEach(function (f) { f.extra = true; });

  var framesLose = start().concat([
    { text: "מזרח משחק קלף נמוך בספייד.",
      plays: ["E:8S"] },
    { text: "דרום מניח <bdi>Q</bdi> בספייד. מערב משחק אחרי דרום, וה-<bdi>K</bdi> שלו גבוה מה-<bdi>Q</bdi>.",
      plays: ["S:QS", "W:KS"], hl: ["KS"] },
    { text: "העקיפה נכשלה. ה-<bdi>K</bdi> לקח את ה-<bdi>Q</bdi>. כאן החוזה נכשל: שמונה לקיחות וחסרה אחת.",
      hl: ["KS"] },
    { text: "עקיפה מצליחה רק כשהקלף הגבוה החסר נמצא אצל היריב שמשחק לפני היד עם ה-<bdi>A Q</bdi>. בלי מידע נוסף זה בערך חצי חצי.",
      hl: [] }
  ]);

  // לוחות תרגול: חמש ידיים שתוכננו ידנית ונבדקו מול הפותר (9 לקיחות כשהמלך במקום, 8 בצד השני).
  // דרום מאוזן (4333, 4432, 5332), צפון גמיש בלי רביעייה או חמישייה בספייד או בהרט (בלי טרנספר וסטיימן). טרם אושרו על ידי איציק.
  function board(n, e, s, w, lead, fin) {
    return { contract: "3NT", declarer: "S", hide: ["E", "W"], lead: lead, needed: 9, finesse: fin, hands: { N: n, E: e, S: s, W: w } };
  }
  // הסברים לעקיפה בחוזה שליט (נכתבו 09.11.2026, ממתינים לאישור איציק)
  var TM = { N: "432.J73.KJ62.KQT", S: "J8.AQT98.AQT.652" };
  var HM = ["AH", "QH", "TH", "9H", "8H", "JH", "7H", "3H"];
  var explainMajors = [
    { text: "עד עכשיו שיחקנו ללא שליט. עכשיו נשחק <bdi>♥4</bdi>, ונצטרך <bdi>10</bdi> לקיחות.<br>בהרט, שהיא השליט, יש לנו <bdi>A Q T 9 8</bdi> בדרום ו-<bdi>J 7 3</bdi> בצפון. חסר ה-<bdi>K</bdi>.",
      suit: "H", hands: TM, hl: HM },
    { text: "העקיפה נשארת אותה עקיפה. קלף קטן בהרט לכיוון ה-<bdi>A Q</bdi>, וחסר ה-<bdi>K</bdi>.",
      suit: "H", hands: TM, hl: ["3H", "QH"] },
    { text: "בשליט העקיפה יכולה להיות בסדרת השליט, כמו כאן בהרט, או בסדרה אחרת. נשאל קודם: מהיכן יבואו הלקיחות החסרות?",
      suit: "H", hands: TM, hl: HM }
  ];
  // חוזה שליט (4H / 4S): 10 לקיחות
  function boardT(contract, n, e, s, w, lead, fin) {
    return { contract: contract, declarer: "S", hide: ["E", "W"], lead: lead, needed: 10, finesse: fin, hands: { N: n, E: e, S: s, W: w } };
  }
  var practiceHearts = [
    boardT("4H", "T2.KJ654.AJT.Q63", "K873.QT3.632.K82", "J96.A97.K9.AJ974", "AQ54.82.Q8754.T5", "W:AS", "C"),
    boardT("4H", "432.J73.KJ62.KQT", "AQ76.K4.8753.J74", "J8.AQT98.AQT.652", "KT95.652.94.A983", "W:AC", "H"),
    boardT("4H", "7653.8632.AK4.J3", "KQT8.KT.73.Q9874", "AJ.AQ54.QJT862.K", "942.J97.95.AT652", "W:AC", "H"),
    boardT("4H", "KJ7.Q9842.JT32.K", "Q654.T.K976.QJ65", "AT83.AJ6.AQ4.T87", "92.K753.85.A9432", "W:AC", "D"),
    boardT("4H", "QT7.AT9.J4.JT752", "K832.32.KT52.984", "J.KQJ87.AQ976.K6", "A9654.654.83.AQ3", "W:9S", "D")
  ];
  var practiceSpades = [
    boardT("4S", "T52.AT7.A42.JT93", "AJ3.6543.765.A84", "KQ8764.QJ9.KJ8.K", "9.K82.QT93.Q7652", "W:7C", "H"),
    boardT("4S", "T8653.K65.J943.A", "A74.JT7.KT85.K94", "QJ2.A842.AQ.QJT2", "K9.Q93.762.87653", "W:8C", "D"),
    boardT("4S", "KQ98.Q5.T64.A863", "A75.T743.J82.KJ4", "JT43.K6.AKQ5.Q75", "62.AJ982.973.T92", "W:AH", "C"),
    boardT("4S", "J84.A63.A962.963", "75.Q975.K874.QT7", "AKQT6.42.Q3.A542", "932.KJT8.JT5.KJ8", "W:KH", "D"),
    boardT("4S", "QT53.T73.Q9.QJ87", "92.965.K543.K632", "A764.AQJ.A76.A95", "KJ8.K842.JT82.T4", "W:JD", "C")
  ];
  var practice = [
    board("863.Q74.A95.AQ75", "Q5.T53.QT743.T83", "AK74.AK6.86.9642", "JT92.J982.KJ2.KJ", "W:2S", "C"),
    board("3.854.AQ763.K982", "T76.A32.T95.T643", "AK942.KQ6.84.QJ5", "QJ85.JT97.KJ2.A7", "W:5S", "D"),
    board("J62.AQ.T65.K8742", "A94.T85.432.AJT3", "KQ8.76432.AKJ.Q5", "T753.KJ9.Q987.96", "W:3S", "H"),
    board("95.T72.K83.AQ862", "A62.Q65.T942.T95", "KQ84.AJ3.AJ6.743", "JT73.K984.Q75.KJ", "W:4H", "C"),
    board("Q52.92.AQJ85.J96", "A876.KT.632.AQ42", "K43.AQ854.K7.K75", "JT9.J763.T94.T83", "W:JS", "H")
  ];

  // לוח 3 הוסר (13.11.2026, איציק): נשאר במקומו כדי שמספרי הלוחות והעמודים לא ישתנו; האפליקציה והבודקים מדלגים עליו
  practice[2].removed = true;

  var practiceAQT = [
    board("J3.64.KQJ8.Q7642", "AT965.KJ8.43.J83", "KQ4.AQT93.972.A5", "872.752.AT65.KT9", "W:5D", "H"),
    board("Q73.84.AQT5.9652", "J92.AT2.7432.AT7", "AK84.KQ6.986.QJ4", "T65.J9753.KJ.K83", "W:5H", "D"),
    board("862.Q75.QJ653.A8", "KJ93.AT2.A74.432", "AQT4.K83.K92.K96", "75.J964.T8.QJT75", "W:QC", "S"),
    board("AK3.K74.AQT95.84", "JT86.J53.J8.KJT9", "Q542.862.762.AQ3", "97.AQT9.K43.7652", "W:9H", "D"),
    board("98.843.Q62.AQT53", "J43.KQT.A7543.J2", "AK72.AJ5.K9.9864", "QT65.9762.JT8.K7", "W:5S", "C")
  ];
  // הסבר ללוח 5 (נכתב לפי איציק, 13.11.2026): למנוע חסימה ב-♣
  practiceAQT[3].expl = "בסדרת <bdi>&#9827;</bdi> צריך לקחת <bdi>5</bdi> לקיחות מהדומם, ולא לחסום את הסדרה.<br>על ה-<bdi>A</bdi> זורקים מהיד את הקלף הגבוה ביותר, <bdi>9</bdi>.<br>על ה-<bdi>Q</bdi> ועל ה-<bdi>T</bdi> זורקים <bdi>8</bdi> ו-<bdi>6</bdi>.<br>על ה-<bdi>5</bdi> זורקים <bdi>4</bdi>, וה-<bdi>3</bdi> בדומם היא לקיחה חמישית.";
  var practiceAJT9 = [
    board("A62.Q73.A943.652", "75.T8642.QJT.KQ8", "K43.A5.K752.AJT9", "QJT98.KJ9.86.743", "W:QS", "C"),
    board("J62.543.Q72.AJT9", "97.QJT7.T653.Q32", "AK83.AK62.A4.764", "QT54.98.KJ98.K85", "W:8D", "C"),
    board("K65.32.KT4.K9863", "932.KQ8.852.AQJ2", "A74.AJT96.AQ3.75", "QJT8.754.J976.T4", "W:QS", "H"),
    board("862.A43.J75.K932", "KQ5.762.KQ642.T4", "AJT9.KQ5.A83.Q76", "743.JT98.T9.AJ85", "W:JH", "S"),
    board("862.AQ4.J75.K932", "KQ3.32.QT863.T64", "AJT9.K65.AK42.Q7", "754.JT987.9.AJ85", "W:JH", "S")
  ];

  var practiceQJT9 = [
    board("Q42.A53.65.QJT97", "A96.T72.JT93.K52", "KJ75.964.AK2.A64", "T83.KQJ8.Q874.83", "W:KH", "C"),
    board("Q73.J84.A63.K952", "T962.A632.42.A63", "AK4.KQ5.QJT97.84", "J85.T97.K85.QJT7", "W:QC", "D"),
    board("63.A62.K985.KJ94", "QT72.875.J3.QT62", "AK4.QJT9.A762.85", "J985.K43.QT4.A73", "W:5S", "H"),
    board("A62.73.T9854.KJ4", "743.8652.AJ.T976", "QJT9.AK4.K72.Q85", "K85.QJT9.Q63.A32", "W:QH", "S"),
    board("4.Q54.QJT97.KJ84", "AT63.T762.K3.T32", "K985.AK3.A62.Q97", "QJ72.J98.854.A65", "W:QS", "D")
  ];

  // סוג 2: A ביד אחת, Q ביד השנייה, חסר K. סוג 3: K-J מול A, חסרה Q. עקיפה פעם מדרום ופעם מצפון (07.11.2026).
  var practiceAvsQ = [
    board("Q72.A9.A62.J8543", "JT6.652.J83.Q762", "A954.K43.KQ75.K9", "K83.QJT87.T94.AT", "W:QH", "S"),
    board("AQ.A84.962.K8653", "JT95.KT5.JT84.QT", "K764.Q963.KQ3.A9", "832.J72.A75.J742", "W:2C", "H"),
    board("AK4.J75.9862.Q83", "Q862.T6.JT43.JT6", "975.KQ8.AK5.A954", "JT3.A9432.Q7.K72", "W:JS", "C"),
    board("K9.Q84.A952.9743", "JT84.JT2.JT4.QT8", "A52.A963.K863.AJ", "Q763.K75.Q7.K652", "W:2C", "H"),
    board("K95.A9.A963.8743", "JT84.JT74.K75.QT", "A62.K8652.Q84.AJ", "Q73.Q3.JT2.K9652", "W:5C", "D")
  ];

  var practiceKJvsA = [
    board("KJ.Q82.A9752.983", "T92.JT75.JT84.QT", "A8654.K3.K63.AJ7", "Q73.A964.Q.K6542", "W:2C", "S"),
    board("A9.A84.K862.Q752", "QT652.Q75.QT9.JT", "K83.KJ63.74.A984", "J74.T92.AJ53.K63", "W:3D", "H"),
    board("KQJ.A85.9742.KJ7", "AT843.QJT.86.T42", "952.974.AK3.A953", "76.K632.QJT5.Q86", "W:2H", "C"),
    board("A9.J85.KJ64.8743", "JT.T932.T92.JT65", "K7432.AK6.A85.K9", "Q865.Q74.Q73.AQ2", "W:5S", "D"),
    board("KQJ.983.9764.A64", "AT52.JT64.KJ.Q52", "843.AK72.A5.KJ73", "976.Q5.QT832.T98", "W:3D", "C")
  ];

  // הסבר לתלמיד. הטקסט והדוגמאות של איציק (6.11.2026). מ-14.11.2026: שולחן אחד לכל חלק הסבר (ידי הלוח הראשון של אותו סוג), שם הסדרה בכל הסבר, לקיחה אחת בכל הסבר. הטקסטים החדשים של Claude, טרם אושרו.
  var X = { N: "K32", W: "A65", E: "QJT94", S: "87" };
  var TQ = { N: "863.Q74.A95.AQ75", S: "AK74.AK6.86.9642" };
  var CQ = ["AC", "QC", "7C", "5C", "9C", "6C", "4C", "2C"];
  var TAQT = { N: "J3.64.KQJ8.Q7642", S: "KQ4.AQT93.972.A5" };
  var HAQT = ["AH", "QH", "TH", "9H", "3H", "6H", "4H"];
  var TQJT9 = { N: "Q42.A53.65.QJT97", S: "KJ75.964.AK2.A64" };
  var CQJT9 = ["AC", "6C", "4C", "QC", "JC", "TC", "9C", "7C"];
  var TAJT9 = { N: "A62.Q73.A943.652", S: "K43.A5.K752.AJT9" };
  var CAJT9 = ["AC", "JC", "TC", "9C", "6C", "5C", "2C"];
  var TAQ5 = { N: "Q72.A9.A62.J8543", S: "A954.K43.KQ75.K9" };
  var SAQ5 = ["AS", "9S", "5S", "4S", "QS", "7S", "2S"];
  var TKJA = { N: "KJ.Q82.A9752.983", S: "A8654.K3.K63.AJ7" };
  var SKJA = ["KS", "JS", "AS", "8S", "6S", "5S", "4S"];
  var explain = [
    { text: "בסדרת הקלב לפעמים נוכל לקחת לקיחה עם קלף נמוך מהקלף של היריב.<br>זה תלוי במקום שבו הקלף של היריב יושב.", suit: "C", hands: X },
    { text: "דוגמה בקלב.", suit: "C", hands: X },
    { text: "נשחק קלף קטן בקלב מדרום לכיוון ה-<bdi>K</bdi> שנמצא בצפון. מערב משחק לפני ה-<bdi>K</bdi>.<br>אם ה-<bdi>A</bdi> אצל מערב, ה-<bdi>K</bdi> שלנו לוקח. אם ה-<bdi>A</bdi> אצל מזרח, ה-<bdi>K</bdi> לא לוקח. הסיכוי שה-<bdi>A</bdi> אצל מערב הוא <bdi>50</bdi> אחוז.",
      suit: "C", hands: X, plays: ["S:7", "W:5", "N:K", "E:4"], hl: ["K"] },
    { text: "ואם ה-<bdi>A</bdi> אצל מערב והוא משחק אותו בקלב, נשים קלף קטן מצפון, ובסיבוב הבא ה-<bdi>K</bdi> שלנו לוקח.",
      suit: "C", hands: X, plays: ["S:7", "W:A", "N:2", "E:4"], hl: ["K"] },
    // ----- A-Q (עמודים 5-12): לוח 1 -----
    { text: "בקלב יש לנו <bdi>A Q 7 5</bdi> בדומם ו-<bdi>9 6 4 2</bdi> ביד. חסר ה-<bdi>K</bdi>. אנחנו לא יודעים אצל מי הוא.", suit: "C", hands: TQ, hl: CQ },
    { text: "נשחק קלף קטן בקלב מהיד לכיוון ה-<bdi>A Q</bdi>. מערב משחק לפני ה-<bdi>Q</bdi> שלנו. אם ה-<bdi>K</bdi> אצל מערב והוא משחק קלף נמוך, ה-<bdi>Q</bdi> לוקחת.",
      suit: "C", hands: TQ, hl: ["2C", "QC"] },
    { text: "אחרי שה-<bdi>Q</bdi> לקחה, ה-<bdi>A</bdi> שלנו לוקח את הלקיחה השנייה בקלב.",
      suit: "C", hands: TQ, hl: ["AC"] },
    { text: "ואם ה-<bdi>K</bdi> של הקלב אצל מזרח? מזרח משחק אחרי ה-<bdi>Q</bdi> שלנו, ולוקח אותה ב-<bdi>K</bdi>. העקיפה נכשלה.",
      suit: "C", hands: TQ, hl: ["QC"] },
    { text: "גם אז ה-<bdi>A</bdi> לוקח, אבל קיבלנו רק לקיחה אחת בקלב.",
      suit: "C", hands: TQ, hl: ["AC"] },
    { text: "מובילים תמיד בקלב מהיד שבלי ה-<bdi>A Q</bdi>, לכיוון ה-<bdi>A Q</bdi>. כך מערב משחק לפני ה-<bdi>Q</bdi>.",
      suit: "C", hands: TQ, hl: ["9C", "6C", "4C", "2C"] },
    { text: "העקיפה בקלב מצליחה כשה-<bdi>K</bdi> אצל השחקן שמשחק לפני ה-<bdi>Q</bdi>.",
      suit: "C", hands: TQ, hl: ["QC"] },
    { text: "יש לנו חמישים אחוז לקחת שתי לקיחות בקלב.", suit: "C", hands: TQ, hl: CQ },
    // ----- A-Q-T (עמודים 13-16): לוח 1 -----
    { text: "בסדרת ההרט יש לנו <bdi>A Q T 9 3</bdi> בדרום, ובצפון <bdi>6 4</bdi>. חסרים ה-<bdi>K</bdi> וה-<bdi>J</bdi>.",
      suit: "H", hands: TAQT, hl: HAQT },
    { text: "חסרים לנו שני קלפים גבוהים בהרט. יש <bdi>75</bdi> אחוז שלפחות אחד מהם אצל מזרח, השחקן שיושב לפני המזלג שלנו. לכן נעקוף מול מזרח.",
      suit: "H", hands: TAQT, hl: ["AH", "QH", "TH"] },
    { text: "נשחק מצפון קלף קטן בהרט. אם מזרח משחק קלף קטן, נעקוף הכי עמוק ונשים את ה-<bdi>T</bdi>.",
      suit: "H", hands: TAQT, hl: ["4H", "TH"] },
    { text: "אחרי שנקבל את היד שוב, נלך שוב לעקיפה בהרט, עכשיו עם ה-<bdi>Q</bdi> מול ה-<bdi>K</bdi> של מזרח.",
      suit: "H", hands: TAQT, hl: ["6H", "QH"] },
    // ----- A מול Q-J-T-9 (עמודים 17-20): לוח 1 -----
    { text: "בסדרת הקלב יש לנו <bdi>A 6 4</bdi> בדרום ו-<bdi>Q J T 9 7</bdi> בצפון. חסר ה-<bdi>K</bdi>.",
      suit: "C", hands: TQJT9, hl: CQJT9 },
    { text: "נוביל מצפון את ה-<bdi>Q</bdi> בקלב. אם מזרח לא מכסה, נשים קלף קטן מדרום, וה-<bdi>Q</bdi> לוקחת.",
      suit: "C", hands: TQJT9, hl: ["QC", "4C"] },
    { text: "ואם מזרח מכסה ב-<bdi>K</bdi> בקלב, ניקח אותו ב-<bdi>A</bdi>.",
      suit: "C", hands: TQJT9, hl: ["AC"] },
    { text: "יש לנו חמישים אחוז שה-<bdi>K</bdi> של הקלב אצל מזרח.", suit: "C", hands: TQJT9, hl: CQJT9 },
    // ----- A-J-T-9 (עמודים 21-23): לוח 1 -----
    { text: "בסדרת הקלב יש לנו <bdi>A J T 9</bdi> בדרום, ובצפון <bdi>6 5 2</bdi>. חסרים ה-<bdi>K</bdi> וה-<bdi>Q</bdi>.",
      suit: "C", hands: TAJT9, hl: CAJT9 },
    { text: "נשחק מצפון קלף קטן בקלב. אם מזרח משחק קלף קטן, נעקוף הכי עמוק ונשים את ה-<bdi>T</bdi>.",
      suit: "C", hands: TAJT9, hl: ["2C", "TC"] },
    { text: "אחרי שנקבל את היד שוב, נלך שוב לעקיפה בקלב.",
      suit: "C", hands: TAJT9, hl: ["5C", "JC"] },
    // ----- A מול Q (עמודים 24-28): לוח 1 -----
    { text: "בסדרת הספייד יש לנו <bdi>A 9 5 4</bdi> בדרום ו-<bdi>Q 7 2</bdi> בצפון. חסר ה-<bdi>K</bdi>.",
      suit: "S", hands: TAQ5, hl: SAQ5 },
    { text: "נשחק מדרום קלף קטן בספייד לכיוון ה-<bdi>Q</bdi>. אם מערב משחק קלף קטן, נשים את ה-<bdi>Q</bdi>, והיא לוקחת.",
      suit: "S", hands: TAQ5, hl: ["4S", "QS"] },
    { text: "ואם מערב משחק את ה-<bdi>K</bdi> בספייד, נשים קלף קטן. ה-<bdi>A</bdi> וה-<bdi>Q</bdi> ייקחו את הלקיחות הבאות.",
      suit: "S", hands: TAQ5, hl: ["2S"] },
    { text: "ואם ה-<bdi>K</bdi> של הספייד אצל מזרח? מזרח משחק אחרי ה-<bdi>Q</bdi>, ולוקח אותה ב-<bdi>K</bdi>. העקיפה נכשלה.",
      suit: "S", hands: TAQ5, hl: ["QS"] },
    { text: "העקיפה בספייד מצליחה כשה-<bdi>K</bdi> אצל השחקן שמשחק לפני ה-<bdi>Q</bdi>. יש לנו חמישים אחוז.",
      suit: "S", hands: TAQ5, hl: SAQ5 },
    // ----- K-J מול A (עמודים 29-33): לוח 1 -----
    { text: "בסדרת הספייד יש לנו <bdi>K J</bdi> בצפון ו-<bdi>A 8 6 5 4</bdi> בדרום. חסרה ה-<bdi>Q</bdi>.",
      suit: "S", hands: TKJA, hl: SKJA },
    { text: "נשחק מדרום קלף קטן בספייד לכיוון ה-<bdi>K J</bdi>. אם מערב משחק קלף קטן, נשים את ה-<bdi>J</bdi>, והוא לוקח.",
      suit: "S", hands: TKJA, hl: ["4S", "JS"] },
    { text: "ואם מערב משחק את ה-<bdi>Q</bdi> בספייד, ניקח אותה ב-<bdi>K</bdi>.",
      suit: "S", hands: TKJA, hl: ["KS"] },
    { text: "ואם ה-<bdi>Q</bdi> של הספייד אצל מזרח? מזרח משחק אחרי ה-<bdi>J</bdi>, ולוקח אותו ב-<bdi>Q</bdi>. העקיפה נכשלה.",
      suit: "S", hands: TKJA, hl: ["JS"] },
    { text: "העקיפה בספייד מצליחה כשה-<bdi>Q</bdi> אצל השחקן שמשחק לפני ה-<bdi>K J</bdi>. יש לנו חמישים אחוז.",
      suit: "S", hands: TKJA, hl: SKJA }
  ];

  // לוחות שבהם ה-K תמיד בצד הלא נכון והעקיפה נכשלת: חמישה לוחות בסך הכל (איציק, 10.11.2026). הידיים נשמרות כמו בלוח המצליח, וההיפוך נעשה בזמן הטעינה (app/practice.js)
  [[practice, 3], [practiceKJvsA, 2], [practiceAJT9, 3], [practiceHearts, 2]].forEach(function (x) { x[0][x[1] - 1].wrongSide = true; });

  window.LESSON = {
    id: "01-finesse",
    title: "עקיפה",
    // סדר המספור של העמודים נשאר כפי שהיה (מספר עמוד לא משתנה). legacy: מזהה הסוג בסדר הישן
    pageOrder: ["x", "p", "p2", "p3", "p4", "p5", "p6", "p7", "p8"],
    sections: [
      // ----- הסבר איך עוקפים (מהקל אל הכבד) -----
      { id: "x", legacy: "x", group: "explain", label: "הקדמה", title: "מהי עקיפה", kind: "slides", slides: explain.slice(0, 4) },   // הקדמה (שקופיות 1-4) ולידה שולחן המשחק
      { id: "a", legacy: "x", title: "משחק", kind: "replay", hidden: true, tabOf: 0, deal: dealWin, frames: framesWin },
      { id: "e-p", legacy: "p", keyId: "p-intro", group: "explain", label: "<bdi>A-Q</bdi>", title: "תרגול: עקיפה רגילה <bdi>A-Q</bdi>", kind: "slides", slides: explain.slice(4, 12) },
      { id: "e-p5", legacy: "p5", keyId: "p5-intro", group: "explain", label: "<bdi>A</bdi> מול <bdi>Q</bdi>", title: "תרגול: <bdi>A</bdi> מול <bdi>Q</bdi>", kind: "slides", slides: explain.slice(23, 28) },
      { id: "e-p6", legacy: "p6", keyId: "p6-intro", group: "explain", label: "<bdi>K-J</bdi> מול <bdi>A</bdi>", title: "תרגול: <bdi>K-J</bdi> מול <bdi>A</bdi>", kind: "slides", slides: explain.slice(28, 33) },
      { id: "e-p2", legacy: "p2", keyId: "p2-intro", group: "explain", label: "<bdi>A-Q-T</bdi>", title: "תרגול: <bdi>A-Q-T</bdi>", kind: "slides", slides: explain.slice(12, 16) },
      { id: "e-p4", legacy: "p4", keyId: "p4-intro", group: "explain", label: "<bdi>A</bdi> מול <bdi>Q-J-T-9</bdi>", title: "תרגול: <bdi>A</bdi> מול <bdi>Q-J-T-9</bdi>", kind: "slides", slides: explain.slice(16, 20) },
      { id: "e-p3", legacy: "p3", keyId: "p3-intro", group: "explain", label: "<bdi>A-J-T-9</bdi>", title: "תרגול: <bdi>A-J-T-9</bdi>", kind: "slides", slides: explain.slice(20, 23) },
      { id: "e-p7", legacy: "p7", keyId: "p7-intro", group: "explain", label: "חוזה שליט", title: "תרגול: עקיפה בחוזה <bdi>♥4</bdi>", kind: "slides", slides: explainMajors },
      // ----- תרגול עקיפה (אותו סדר) -----
      { id: "p", legacy: "p", group: "practice", label: "<bdi>A-Q</bdi>", title: "תרגול: עקיפה רגילה <bdi>A-Q</bdi>", kind: "practice", deals: practice },
      { id: "p5", legacy: "p5", group: "practice", label: "<bdi>A</bdi> מול <bdi>Q</bdi>", title: "תרגול: <bdi>A</bdi> מול <bdi>Q</bdi>", kind: "practice", deals: practiceAvsQ },
      { id: "p6", legacy: "p6", group: "practice", label: "<bdi>K-J</bdi> מול <bdi>A</bdi>", title: "תרגול: <bdi>K-J</bdi> מול <bdi>A</bdi>", kind: "practice", deals: practiceKJvsA },
      { id: "p2", legacy: "p2", group: "practice", label: "<bdi>A-Q-T</bdi>", title: "תרגול: <bdi>A-Q-T</bdi>", kind: "practice", deals: practiceAQT },
      { id: "p4", legacy: "p4", group: "practice", label: "<bdi>A</bdi> מול <bdi>Q-J-T-9</bdi>", title: "תרגול: <bdi>A</bdi> מול <bdi>Q-J-T-9</bdi>", kind: "practice", deals: practiceQJT9 },
      { id: "p3", legacy: "p3", group: "practice", label: "<bdi>A-J-T-9</bdi>", title: "תרגול: <bdi>A-J-T-9</bdi>", kind: "practice", deals: practiceAJT9 },
      { id: "p7", legacy: "p7", group: "practice", label: "<bdi>♥4</bdi>", title: "תרגול: עקיפה בחוזה <bdi>♥4</bdi>", kind: "practice", deals: practiceHearts },
      { id: "p8", legacy: "p8", group: "practice", label: "<bdi>♠4</bdi>", title: "תרגול: עקיפה בחוזה <bdi>♠4</bdi>", kind: "practice", deals: practiceSpades }
    ]
  };
})();
