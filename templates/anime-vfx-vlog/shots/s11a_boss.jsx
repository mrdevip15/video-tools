// S11a · Boss intro. Source 14:10.7–14:13.0 (arcade_target from 1.5 s). The purple prize box
// comes into view and the frame freezes into a boss card: crimson monochrome, two diagonal
// bands, "BOSS / MESIN CAPIT", and a reticle locking onto the box. Then play resumes.
// @comp S11a boss intro

var IN = 1.5, FREEZE = 0.5, RESUME = 3.0, DUR = 4.3;
var box = [600, 380];
var plateItem = footage(ROOT + "/media/arcade_target.mov");
var main = newComp("S11a boss intro", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var plate = main.layers.add(plateItem);
remap(plate, [[0, IN], [FREEZE, IN + FREEZE], [RESUME, IN + FREEZE + 0.001, "hold"], [DUR, IN + FREEZE + (DUR - RESUME)]], DUR);
plate.name = "Plate";
keys(plate.property("Audio").property("Audio Levels"), [[FREEZE - fr(1), [0, 0]], [FREEZE, [-60, -60]], [RESUME, [-60, -60]], [RESUME + 0.15, [0, 0]]]);

var mono = adjustment(main, "Boss monochrome", FREEZE, RESUME);
fx(mono, "Black & White", {});
fx(mono, "Tint", { "Map Black To": [0.06, 0.0, 0.02, 1], "Map White To": [1, 0.75, 0.72, 1] });

function band(label, color, y, rot, delay, fromX) {
  var l = main.layers.addShape();
  l.name = label;
  span(l, FREEZE + delay, RESUME);
  var g = l.property("Contents").addProperty("ADBE Vector Group");
  setv(g.property("Contents").addProperty("ADBE Vector Shape - Rect"), { "Size": [3000, 250] });
  setv(g.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": color.concat([1]) });
  setv(l.transform, { "Rotation": rot });
  keys(l.transform.property("Position"), [[FREEZE + delay, [fromX, y], "out"], [FREEZE + delay + fr(6), [960, y], "both"], [RESUME - fr(4), [990, y], "in"], [RESUME, [-fromX + 1920, y]]]);
  return l;
}
band("Band red", [0.78, 0.06, 0.12], 640, -12, fr(1), 3600);
band("Band black", [0.04, 0.02, 0.03], 860, -12, fr(3), -1700);

// reticle locking onto the box
var ret = main.layers.addShape();
ret.name = "Reticle";
span(ret, FREEZE + fr(4), RESUME);
var rg = ret.property("Contents").addProperty("ADBE Vector Group");
setv(rg.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [360, 360] });
setv(rg.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": [1, 0.2, 0.2, 1], "Stroke Width": 10, "Dashes/Dash": 120, "Dashes/Gap": 50 });
var rg2 = ret.property("Contents").addProperty("ADBE Vector Group");
setv(rg2.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [250, 250] });
setv(rg2.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": [1, 1, 1, 1], "Stroke Width": 4 });
setv(ret.transform, { "Position": box, "Rotation": "=time * 160" });
keys(ret.transform.property("Scale"), [[FREEZE + fr(4), [320, 320], "out"], [FREEZE + fr(12), [100, 100], "both"], [FREEZE + fr(14), [112, 112]], [FREEZE + fr(16), [100, 100]]]);
fx(ret, "Glow", { "Glow Threshold": 30, "Glow Radius": 20, "Glow Intensity": 1.2, "Composite Original": 2 });

// lettering
sfxText(main, "BOSS", [1310, 600], FREEZE + fr(6), { size: 250, rotation: -12, font: "Impact", tracking: 40, fill: [1, 1, 1], stroke: [0.78, 0.06, 0.12], outer: [0.04, 0.02, 0.03], hold: RESUME - FREEZE - fr(10), slam: 240 });
sfxText(main, "MESIN CAPIT", [1330, 830], FREEZE + fr(10), { size: 104, rotation: -12, font: "Impact", tracking: 120, fill: [1, 0.85, 0.3], stroke: [0.04, 0.02, 0.03], outer: [0.04, 0.02, 0.03], hold: RESUME - FREEZE - fr(14), slam: 160 });
sfxText(main, "クレーンゲーム", [1500, 170], FREEZE + fr(12), { size: 70, rotation: -12, fill: [1, 1, 1], stroke: [0.78, 0.06, 0.12], hold: RESUME - FREEZE - fr(16), slam: 150 });
speedLines(main, "Boss lines", box, FREEZE, RESUME, { color: "black", density: 5, clear: 260, thin: 140, posterize: 8 });

var flash = solid(main, "Freeze flash", [1, 1, 1]);
span(flash, FREEZE, FREEZE + fr(2));
cameraRig(main, [[FREEZE, 14, 5], [FREEZE + fr(6), 20, 4]], null, [[0, 100], [FREEZE, 100], [FREEZE + fr(2), 108, "out"], [RESUME - 0.05, 112], [RESUME + fr(1), 100, "out"]]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s11a_boss_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
