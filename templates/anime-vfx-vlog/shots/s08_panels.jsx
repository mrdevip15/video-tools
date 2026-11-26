// S08 · Shopping montage page, 3.2 s. Three moving shots slam onto a manga page as slanted
// panels, one per beat: the snack crane (4:53.8), the coin machine (5:18.6) and the konbini
// door (6:27.5). Each panel keeps playing inside its frame.
// @comp S08 panels

var DUR = 3.2;
var page = [0.965, 0.945, 0.905];
var main = newComp("S08 panels", DUR);
var paper = solid(main, "Paper", page);
fx(paper, "Noise", { "Amount of Noise": 4 });

function poly(pts) {
  var s = new Shape();
  s.vertices = pts;
  s.closed = true;
  return s;
}
function videoPanel(name, file, pts, t, from, lettering) {
  var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (var i = 0; i < pts.length; i++) { x0 = Math.min(x0, pts[i][0]); x1 = Math.max(x1, pts[i][0]); y0 = Math.min(y0, pts[i][1]); y1 = Math.max(y1, pts[i][1]); }
  var pc = newComp("S08 " + name, DUR);
  var v = pc.layers.add(footage(file));
  v.startTime = t;
  var sc = Math.max((x1 - x0) / 1920, (y1 - y0) / 1080) * 106;
  setv(v.transform, { "Position": [(x0 + x1) / 2, (y0 + y1) / 2], "Scale": [sc, sc] });
  var l = main.layers.add(pc);
  l.name = name;
  span(l, t, DUR);
  l.Masks.addProperty("Mask").property("Mask Path").setValue(poly(pts));
  keys(l.transform.property("Position"), [[t, [960 + from[0], 540 + from[1]], "out"], [t + fr(5), [960, 540], "both"]]);
  var b = main.layers.addShape();
  b.name = name + " border";
  span(b, t, DUR);
  var g = b.property("Contents").addProperty("ADBE Vector Group");
  g.property("Contents").addProperty("ADBE Vector Shape - Group").property("Path").setValue(poly(pts));
  setv(g.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": [0.04, 0.04, 0.05, 1], "Stroke Width": 10 });
  keys(b.transform.property("Position"), [[t, from], [t + fr(5), [0, 0], "both"]]);
  if (lettering) sfxText(main, lettering.text, lettering.pos, t + fr(4), { size: lettering.size || 110, rotation: lettering.rot || -6, hold: DUR - t - fr(6), slam: 170, fill: lettering.fill, stroke: lettering.stroke });
  return l;
}

videoPanel("Panel snacks", ROOT + "/media/snack.mov", [[40, 40], [1060, 40], [940, 560], [40, 560]], 0.0, [-1200, 0], { text: "ゲット?!", pos: [300, 150], fill: [1, 0.95, 0.6], stroke: [0.8, 0.2, 0.05] });
videoPanel("Panel coins", ROOT + "/media/coins.mov", [[1090, 40], [1880, 40], [1880, 560], [970, 560]], 0.4, [1200, 0], { text: "チャリン", pos: [1640, 140], size: 96, rot: 7, fill: [1, 0.9, 0.4], stroke: [0.55, 0.35, 0.02] });
videoPanel("Panel konbini", ROOT + "/media/konbini.mov", [[40, 590], [1880, 590], [1880, 1040], [40, 1040]], 0.8, [0, 900], { text: "ピンポーン♪", pos: [1560, 690], size: 96, rot: -5, fill: [0.7, 1, 0.75], stroke: [0.05, 0.45, 0.2] });

cameraRig(main, [[0, 6, 6], [0.4, 6, 6], [0.8, 8, 6]], null, [[0, 100], [DUR, 103]]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s08_panels_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
