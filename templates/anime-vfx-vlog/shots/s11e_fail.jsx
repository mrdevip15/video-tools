// S11e · The big attempt. Source 14:45.0–14:50.6 (arcade_pin from 2.0 s). The claw grips, the
// lift slows to 50% with heartbeat punches, his "Let's go." stays in sync, and at the slip
// (plate 5.97 s) the frame cracks into ink impact frames; the box falls in real time under a
// red 失敗 (failed) stamp while the colour drains.
// @comp S11e fail

var IN = 2.0, SLOW = 2.5, SLIP = 5.44, HOLD_END = 5.84, DUR = 7.5;
var SLIP_SRC = 5.97;
var box = [1040, 600];
var plateItem = footage(ROOT + "/media/arcade_pin.mov");
var main = newComp("S11e fail", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var REMAP = [[0, IN], [SLOW, IN + SLOW], [SLIP, SLIP_SRC, "in"], [HOLD_END, SLIP_SRC + 0.001, "hold"], [DUR, SLIP_SRC + (DUR - HOLD_END)]];
function picture() { var l = main.layers.add(plateItem); remap(l, REMAP, DUR); return l; }
var plate = picture();
plate.name = "Plate";
keys(plate.property("Audio").property("Audio Levels"), [[SLOW - 0.1, [0, 0]], [SLOW + 0.15, [-60, -60]], [HOLD_END, [-60, -60]], [HOLD_END + 0.2, [-6, -6]]]);
var voice = main.layers.add(plateItem);
voice.name = "Let's go (real speed)";
voice.enabled = false;
voice.startTime = (SLOW + (5.38 - IN - SLOW) * 2) - 5.38;
keys(voice.property("Audio").property("Audio Levels"), [[4.1, [-60, -60]], [4.2, [3, 3]], [5.0, [3, 3]], [5.1, [-60, -60]]]);

var tension = speedLines(main, "Tension lines", box, SLOW, SLIP, { color: "white", density: 6, clear: 340, thin: 176 });
keys(tension.transform.property("Opacity"), [[SLOW, 0], [SLOW + 0.6, 35, "in"]]);
var beats = [3.0, 3.75, 4.4, 4.95];
for (var i = 0; i < beats.length; i++) {
  sfxText(main, "ドクン", [1500 - (i % 2) * 1060, 250 + (i % 2) * 560], beats[i], { size: 90 + i * 10, rotation: (i % 2 ? -7 : 6), fill: [1, 0.95, 0.95], stroke: [0.55, 0.02, 0.12], hold: 0.3, slam: 170 });
}

// the slip: flash, ink impact frames, then the fall in drained colour
speedLines(main, "Slip lines", box, SLIP, HOLD_END, { color: "black", density: 4, clear: 280, thin: 120, posterize: 30 });
impactFrames(main, SLIP, 4);
var drain = adjustment(main, "Drain", HOLD_END, DUR);
fx(drain, "Hue/Saturation", { "Master Saturation": -80, "Master Lightness": -10 });
var gloom = motionStreaks(main, "Gloom lines", HOLD_END, DUR, { vertical: true, density: 5, thin: 150, speed: 2500 });
gloom.blendingMode = BlendingMode.MULTIPLY;
fx(gloom, "Invert", {});
keys(gloom.transform.property("Opacity"), [[HOLD_END, 0], [HOLD_END + 0.4, 60]]);

// red hanko stamp: 失敗
var stamp = main.layers.addShape();
stamp.name = "Stamp frame";
span(stamp, HOLD_END + 0.1, DUR);
var sg = stamp.property("Contents").addProperty("ADBE Vector Group");
setv(sg.property("Contents").addProperty("ADBE Vector Shape - Rect"), { "Size": [560, 300], "Roundness": 24 });
setv(sg.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": [0.85, 0.08, 0.1, 1], "Stroke Width": 22 });
setv(stamp.transform, { "Position": [1360, 420], "Rotation": -10 });
keys(stamp.transform.property("Scale"), [[HOLD_END + 0.1, [220, 220], "out"], [HOLD_END + 0.1 + fr(3), [95, 95], "both"], [HOLD_END + 0.1 + fr(5), [100, 100]]]);
fx(stamp, "Roughen Edges", { "Border": 6, "Scale": 40 });
sfxText(main, "失敗", [1360, 420], HOLD_END + 0.1, { size: 220, rotation: -10, fill: [0.85, 0.08, 0.1], stroke: [0.85, 0.08, 0.1], outer: [1, 1, 1], hold: DUR - HOLD_END, slam: 220, tracking: 80 });

cameraRig(main,
  [[3.0, 6, 6], [3.75, 7, 6], [4.4, 8, 6], [4.95, 9, 6], [SLIP, 30, 3.5], [HOLD_END + 0.1, 14, 5]],
  [[0, 1.5], [SLOW, 2.5], [SLIP - 0.1, 4], [SLIP, 0]],
  [[0, 102], [SLOW, 102], [3.0, 102], [3.05, 105, "out"], [3.4, 103], [3.75, 103], [3.8, 106, "out"], [4.2, 104],
   [4.4, 104], [4.45, 107, "out"], [4.8, 105], [4.95, 105], [5.0, 108, "out"], [SLIP - 0.05, 107], [SLIP + fr(2), 115, "out"], [HOLD_END, 110], [DUR, 104]]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s11e_fail_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
