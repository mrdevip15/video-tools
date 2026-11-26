// S13 · "Saya capek. Kita semua capek." Source 17:14.8–17:22.2. After "kita semua capek"
// (4.2 s) his soul slips out of his mouth as a little ghost and floats up out of frame while
// he fades pale; "スゥ…" drifts with it.
// @comp S13 tired

var DUR = 7.4, OUT = 4.2;
var mouth = [[4.0, [990, 305]], [5.0, [1070, 250]], [6.0, [1100, 210]], [7.4, [1110, 200]]];
var plateItem = footage(ROOT + "/media/tired.mov");
var main = newComp("S13 tired", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var plate = main.layers.add(plateItem);
plate.name = "Plate";
fx(plate, "Hue/Saturation", { "Master Saturation": [[OUT, 0], [OUT + 1.0, -65]], "Master Lightness": [[OUT, 0], [OUT + 1.0, 18]] });

// the soul: a small ghost with a wavy tail
var soulComp = newComp("S13 soul", DUR, 400, 500);
var soulShape = soulComp.layers.addShape();
soulShape.name = "Ghost";
var body = soulShape.property("Contents").addProperty("ADBE Vector Group");
var bp = body.property("Contents").addProperty("ADBE Vector Shape - Group");
var bs = new Shape();
bs.vertices = [[0, -120], [90, -30], [40, 120], [0, 230], [-40, 120], [-90, -30]];
bs.inTangents = [[-55, 0], [0, -60], [30, -50], [10, -30], [-10, 40], [-20, 60]];
bs.outTangents = [[55, 0], [-10, 70], [-25, 40], [-10, -30], [10, -40], [0, -60]];
bs.closed = true;
bp.property("Path").setValue(bs);
setv(body.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": [0.93, 0.97, 1, 1] });
setv(body.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": [0.3, 0.45, 0.85, 1], "Stroke Width": 9 });
var eyes = [[-32, -30], [32, -30]];
for (var i = 0; i < 2; i++) {
  var eg = soulShape.property("Contents").addProperty("ADBE Vector Group");
  setv(eg.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [26, 40], "Position": eyes[i] });
  setv(eg.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": [0.15, 0.18, 0.3, 1] });
}
var mg = soulShape.property("Contents").addProperty("ADBE Vector Group");
setv(mg.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [34, 22], "Position": [0, 18] });
setv(mg.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": [0.15, 0.18, 0.3, 1] });
setv(soulShape.transform, { "Position": [200, 200] });
fx(soulShape, "Wave Warp", { "Wave Height": 8, "Wave Width": 120, "Direction": 90, "Wave Speed": 1.4 });
fx(soulShape, "Glow", { "Glow Threshold": 40, "Glow Radius": 30, "Glow Intensity": 1.0, "Composite Original": 2 });

var soul = main.layers.add(soulComp);
soul.name = "Soul";
span(soul, OUT, DUR);
setv(soul.transform, { "Anchor Point": [200, 260], "Opacity": 94 });
var path = [[OUT, mouth[0][1]], [OUT + 0.6, [1150, 280]], [OUT + 1.6, [1380, 230]], [OUT + 2.6, [1560, 180]], [DUR, [1660, 140]]];
keys(soul.transform.property("Position"), path);
keys(soul.transform.property("Scale"), [[OUT, [10, 30], "out"], [OUT + 0.5, [70, 75], "both"], [OUT + 1.5, [85, 85]]]);
soul.transform.property("Rotation").expression = "Math.sin(time * 4) * 8";
sfxText(main, "スゥ…", [1330, 560], OUT + 0.4, { size: 110, rotation: 8, fill: [0.9, 0.95, 1], stroke: [0.35, 0.45, 0.75], hold: 2.4, slam: 120 });

cameraRig(main, [], null, [[0, 100], [OUT, 100], [DUR, 104, "in"]]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s13_tired_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
