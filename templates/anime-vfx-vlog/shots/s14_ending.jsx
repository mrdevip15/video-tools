// S14 · Recap manga page. Source 20:03.1–20:06.1 (One Piece shelf). The shelf freezes into an
// inked panel and shrinks into the big bottom-right panel of a manga page while four key
// moments of the episode slap in as colour panels: the power-up, the finger gun, the barrier
// and the failed grab. FilmCraft turns the page into the end card (S15).
// @comp S14 ending

var FREEZE = 3.0, SHRINK = 3.45, LAND = 4.0, DUR = 6.0;
var page = [0.965, 0.945, 0.905];
var plateItem = footage(ROOT + "/media/onepiece.mov");

// the live shot, frozen and inked
var live = newComp("S14 live", DUR);
var shelf = live.layers.add(plateItem);
remap(shelf, [[0, 0], [FREEZE, FREEZE], [DUR, FREEZE + 0.001, "hold"]], DUR);
var ink = adjustment(live, "Ink", FREEZE + fr(1), DUR);
fx(ink, "Black & White", {});
fx(ink, "Levels", { "Input Black": 0.15, "Input White": 0.8, "Gamma": 1.05 });
fx(ink, "Posterize", { "Level": 4 });
var flash = solid(live, "Freeze flash", [1, 1, 1]);
span(flash, FREEZE, FREEZE + fr(2));

var main = newComp("S14 ending", DUR);
var paper = solid(main, "Paper", page);
fx(paper, "Noise", { "Amount of Noise": 4 });

function poly(pts, dx, dy) {
  var s = new Shape();
  var v = [];
  for (var i = 0; i < pts.length; i++) v.push([pts[i][0] - (dx || 0), pts[i][1] - (dy || 0)]);
  s.vertices = v;
  s.closed = true;
  return s;
}
function border(name, pts, t) {
  var b = main.layers.addShape();
  b.name = name + " border";
  span(b, t, DUR);
  var g = b.property("Contents").addProperty("ADBE Vector Group");
  g.property("Contents").addProperty("ADBE Vector Shape - Group").property("Path").setValue(poly(pts));
  setv(g.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": [0.04, 0.04, 0.05, 1], "Stroke Width": 10 });
  setv(b.transform, { "Position": [0, 0] });
  return b;
}
function panel(name, file, pts, t, from) {
  var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (var i = 0; i < pts.length; i++) { x0 = Math.min(x0, pts[i][0]); x1 = Math.max(x1, pts[i][0]); y0 = Math.min(y0, pts[i][1]); y1 = Math.max(y1, pts[i][1]); }
  var pc = newComp("S14 " + name, DUR);
  var img = pc.layers.add(footage(file));
  var sc = Math.max((x1 - x0) / img.source.width, (y1 - y0) / img.source.height) * 104;
  setv(img.transform, { "Position": [(x0 + x1) / 2, (y0 + y1) / 2], "Scale": [sc, sc] });
  var l = main.layers.add(pc);
  l.name = name;
  span(l, t, DUR);
  var m = l.Masks.addProperty("Mask");
  m.property("Mask Path").setValue(poly(pts));
  keys(l.transform.property("Position"), [[t, [960 + from[0], 540 + from[1]], "out"], [t + fr(6), [960, 540], "both"]]);
  var b = border(name, pts, t);
  keys(b.transform.property("Position"), [[t, from], [t + fr(6), [0, 0], "both"]]);
  return l;
}

var P1 = [[50, 50], [700, 50], [640, 480], [50, 480]];
var P2 = [[730, 50], [1300, 50], [1250, 480], [670, 480]];
var P3 = [[1330, 50], [1870, 50], [1870, 480], [1280, 480]];
var P4 = [[50, 510], [880, 510], [820, 1030], [50, 1030]];
var P5 = [[910, 510], [1870, 510], [1870, 1030], [850, 1030]];

panel("Panel power-up", ROOT + "/panels/p_powerup.png", P1, SHRINK + 0.15, [-900, 0]);
panel("Panel finger gun", ROOT + "/panels/p_finger.png", P2, SHRINK + 0.3, [0, -700]);
panel("Panel barrier", ROOT + "/panels/p_barrier.png", P3, SHRINK + 0.45, [900, 0]);
panel("Panel fail", ROOT + "/panels/p_fail.png", P4, SHRINK + 0.6, [-900, 300]);

// the live shot shrinks from full frame into P5
var liveLayer = main.layers.add(live);
liveLayer.name = "Live shot";
var target = [1360, 770], tscale = 54;
keys(liveLayer.transform.property("Position"), [[SHRINK, [960, 540], "both"], [LAND, target, "both"]]);
keys(liveLayer.transform.property("Scale"), [[SHRINK, [100, 100], "both"], [LAND, [tscale, tscale], "both"]]);
var lm = liveLayer.Masks.addProperty("Mask");
var inv = [];
for (var i = 0; i < P5.length; i++) inv.push([(P5[i][0] - target[0]) / (tscale / 100) + 960, (P5[i][1] - target[1]) / (tscale / 100) + 540]);
lm.property("Mask Path").setValue(poly(inv));
keys(lm.property("Mask Expansion"), [[SHRINK, 1400], [LAND, 0, "in"]]);
var b5 = border("Panel shelf", P5, LAND);
keys(b5.transform.property("Opacity"), [[LAND, 0], [LAND + fr(3), 100]]);

// a narration box in the big panel
var box = main.layers.addShape();
box.name = "Narration box";
span(box, LAND + 0.3, DUR);
var bg = box.property("Contents").addProperty("ADBE Vector Group");
setv(bg.property("Contents").addProperty("ADBE Vector Shape - Rect"), { "Size": [520, 96] });
setv(bg.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": [1, 1, 1, 1] });
setv(bg.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": [0.04, 0.04, 0.05, 1], "Stroke Width": 6 });
setv(box.transform, { "Position": [1580, 580] });
keys(box.transform.property("Opacity"), [[LAND + 0.3, 0], [LAND + 0.45, 100]]);
var note = main.layers.addText("…dan hari pun berakhir.");
note.name = "Narration";
span(note, LAND + 0.35, DUR);
var nd = note.property("Source Text").value;
nd.font = "SegoeUI-Bold"; nd.fontSize = 40; nd.applyFill = true; nd.fillColor = [0.04, 0.04, 0.05]; nd.applyStroke = false;
nd.justification = ParagraphJustification.CENTER_JUSTIFY;
note.property("Source Text").setValue(nd);
var nr = note.sourceRectAtTime(LAND + 0.5, false);
setv(note.transform, { "Anchor Point": [nr.left + nr.width / 2, nr.top + nr.height / 2], "Position": [1580, 580] });
keys(note.transform.property("Opacity"), [[LAND + 0.35, 0], [LAND + 0.55, 100]]);

cameraRig(main, [[FREEZE, 10, 6], [LAND, 6, 6]], null, [[0, 100], [LAND, 100], [DUR, 103, "in"]]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s14_ending_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
var shelfAudio = main.layers.add(plateItem);
shelfAudio.name = "Shelf audio";
shelfAudio.enabled = false;
keys(shelfAudio.property("Audio").property("Audio Levels"), [[FREEZE - 0.1, [0, 0]], [FREEZE, [-60, -60]]]);
shelfAudio.moveToEnd();
