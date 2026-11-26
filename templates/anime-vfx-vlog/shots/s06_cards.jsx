// S06 · Location cards (alpha overlays, 3 s each, back to back): an anime place caption with a
// drawn rule, the Japanese name set vertically and the local name beside it.
// Card order and start times: Hachikō 0, Mega Donki 3, BOOKOFF 6, Tokyo malam 9, Stasiun 12.
// Render with --prores 4444 (alpha) and pick each card in FilmCraft by its start time.
// @comp S06 cards

var CARD = 3.0;
var cards = [
  { jp: "ハチ公前", id: "HACHIKŌ", sub: "Shibuya, Tokyo" },
  { jp: "ドンキ", id: "MEGA DONKI", sub: "Shibuya" },
  { jp: "古本屋", id: "BOOKOFF", sub: "Toko buku bekas" },
  { jp: "東京の夜", id: "TOKYO, MALAM", sub: "Hari 2" },
  { jp: "駅", id: "STASIUN", sub: "Pulang dulu" }
];
var main = newComp("S06 cards", CARD * cards.length);

function card(c, t) {
  var x = 150, y = 150;
  var rule = main.layers.addShape();
  rule.name = c.id + " rule";
  span(rule, t, t + CARD);
  var g = rule.property("Contents").addProperty("ADBE Vector Group");
  var p = g.property("Contents").addProperty("ADBE Vector Shape - Group");
  var s = new Shape();
  s.vertices = [[0, 0], [0, 420]];
  s.closed = false;
  p.property("Path").setValue(s);
  setv(g.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": [1, 1, 1, 1], "Stroke Width": 6 });
  var tr = rule.property("Contents").addProperty("ADBE Vector Filter - Trim");
  keys(tr.property("End"), [[t, 0, "out"], [t + 0.35, 100]]);
  setv(rule.transform, { "Position": [x, y] });
  keys(rule.transform.property("Opacity"), [[t + CARD - 0.3, 100], [t + CARD - 0.05, 0]]);

  var jp = main.layers.addText(c.jp.split("").join("\r"));
  jp.name = c.id + " vertical";
  span(jp, t + 0.12, t + CARD);
  var d = jp.property("Source Text").value;
  d.font = "YuGothic-Bold"; d.fontSize = 84; d.leading = 92; d.applyFill = true; d.fillColor = [1, 1, 1];
  d.applyStroke = true; d.strokeColor = [0.05, 0.05, 0.1]; d.strokeWidth = 10; d.strokeOverFill = false;
  d.justification = ParagraphJustification.CENTER_JUSTIFY;
  jp.property("Source Text").setValue(d);
  var r = jp.sourceRectAtTime(t + 0.2, false);
  setv(jp.transform, { "Anchor Point": [r.left + r.width / 2, r.top] });
  keys(jp.transform.property("Position"), [[t + 0.12, [x + 70, y - 40], "out"], [t + 0.45, [x + 70, y + 10], "both"], [t + CARD, [x + 70, y + 22]]]);
  fx(jp, "Linear Wipe", { "Transition Completion": [[t + 0.12, 100], [t + 0.5, 0, "in"], [t + CARD - 0.35, 0], [t + CARD - 0.05, 100, "in"]], "Wipe Angle": 180, "Feather": 40 });

  var name = main.layers.addText(c.id);
  name.name = c.id + " name";
  span(name, t + 0.25, t + CARD);
  var d2 = name.property("Source Text").value;
  d2.font = "Impact"; d2.fontSize = 76; d2.tracking = 120; d2.applyFill = true; d2.fillColor = [1, 1, 1];
  d2.applyStroke = true; d2.strokeColor = [0.05, 0.05, 0.1]; d2.strokeWidth = 8; d2.strokeOverFill = false; d2.justification = ParagraphJustification.LEFT_JUSTIFY;
  name.property("Source Text").setValue(d2);
  keys(name.transform.property("Position"), [[t + 0.25, [x + 170, y + 110], "out"], [t + 0.6, [x + 150, y + 110], "both"], [t + CARD, [x + 158, y + 110]]]);
  keys(name.transform.property("Opacity"), [[t + 0.25, 0], [t + 0.5, 100], [t + CARD - 0.3, 100], [t + CARD - 0.05, 0]]);

  var sub = main.layers.addText(c.sub);
  sub.name = c.id + " subtitle";
  span(sub, t + 0.4, t + CARD);
  var d3 = sub.property("Source Text").value;
  d3.font = "SegoeUI-Bold"; d3.fontSize = 40; d3.tracking = 60; d3.applyFill = true; d3.fillColor = [1, 0.86, 0.45];
  d3.applyStroke = true; d3.strokeColor = [0.05, 0.05, 0.1]; d3.strokeWidth = 6; d3.strokeOverFill = false; d3.justification = ParagraphJustification.LEFT_JUSTIFY;
  sub.property("Source Text").setValue(d3);
  keys(sub.transform.property("Position"), [[t + 0.4, [x + 170, y + 175], "out"], [t + 0.75, [x + 152, y + 175], "both"], [t + CARD, [x + 158, y + 175]]]);
  keys(sub.transform.property("Opacity"), [[t + 0.4, 0], [t + 0.65, 100], [t + CARD - 0.3, 100], [t + CARD - 0.05, 0]]);
}
for (var i = 0; i < cards.length; i++) card(cards[i], i * CARD);
