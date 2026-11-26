// S00 · Cold open. Source 14:44.6–14:50.0 (claw machine). The claw drops and grips in real
// time, the lift plays at 40% with heartbeat punches, then the picture freezes just before the
// box slips and turns into an inked manga panel: "あと少し…!!" / "DIKIT LAGI…".
// @comp S00 cold open

var DUR = 6.8;
var GRIP = 1.95, SLOW_END = 4.7, FREEZE = 5.3;
var FREEZE_SRC = 131 / FPS;
var box = [1040, 620];

var plateItem = footage(ROOT + "/media/coldopen.mov");
var main = newComp("S00 cold open", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var REMAP = [[0, 0.65], [GRIP, 2.6], [SLOW_END, 3.7, "in"], [FREEZE, FREEZE_SRC, "in"], [DUR, FREEZE_SRC, "hold"]];
function platePicture() {
  var l = main.layers.add(plateItem);
  remap(l, REMAP, DUR);
  return l;
}

var plate = platePicture();
plate.name = "Plate";
keys(plate.property("Audio").property("Audio Levels"), [[GRIP - 0.2, [0, 0]], [GRIP + 0.25, [-48, -48]]]);
fx(plate, "Hue/Saturation", { "Master Saturation": [[GRIP, 0], [GRIP + 0.4, -35]] });

// slow-motion tension: dim edges, gathering lines on the box
var dim = solid(main, "Tension dim", [0.03, 0.0, 0.05]);
fx(dim, "Gradient Ramp", { "Start of Ramp": box, "Start Color": [0, 0, 0, 1], "End of Ramp": [box[0] + 1100, box[1]], "End Color": [1, 1, 1, 1], "Ramp Shape": 2 });
dim.blendingMode = BlendingMode.MULTIPLY;
fx(dim, "Invert", {});
keys(dim.transform.property("Opacity"), [[GRIP, 0], [GRIP + 0.6, 55, "in"], [FREEZE, 70]]);
var tension = speedLines(main, "Tension lines", box, GRIP, FREEZE, { color: "white", density: 6, clear: 330, thin: 175 });
keys(tension.transform.property("Opacity"), [[GRIP, 0], [GRIP + 0.8, 30, "in"], [FREEZE - 0.1, 45]]);

// the freeze: manga ink panel with black focus lines
mangaInk(main, platePicture, FREEZE + fr(1), DUR, { levels: 4, black: 0.12, white: 0.82, edges: 45 });
speedLines(main, "Freeze lines", box, FREEZE + fr(1), DUR, { color: "black", density: 4, clear: 360, thin: 135, posterize: 8 });
var flash = solid(main, "Freeze flash", [1, 1, 1]);
span(flash, FREEZE, FREEZE + fr(1));

// heartbeat lettering on each slow-motion pulse
var beats = [2.25, 3.05, 3.75, 4.35];
for (var i = 0; i < beats.length; i++) {
  sfxText(main, "ドクン", [1520 - (i % 2) * 1050, 260 + (i % 2) * 520], beats[i], { size: 92 + i * 10, rotation: (i % 2 ? -7 : 6), fill: [1, 0.95, 0.95], stroke: [0.55, 0.02, 0.12], hold: 0.32, slam: 170 });
}
sfxText(main, "あと少し…!!", [1360, 235], FREEZE + fr(3), { size: 138, rotation: 5, fill: [0.04, 0.03, 0.03], stroke: [0.04, 0.03, 0.03], outer: [1, 1, 1], hold: DUR - FREEZE, slam: 200 });
var sub = sfxText(main, "DIKIT LAGI…", [1400, 400], FREEZE + fr(7), { size: 96, rotation: 5, font: "Impact", tracking: 20, fill: [1, 0.86, 0.2], stroke: [0.04, 0.03, 0.03], outer: [0.04, 0.03, 0.03], hold: DUR - FREEZE, slam: 150 });

// camera: heartbeat punches in slow motion, a hit on the freeze, then a slow push
cameraRig(main,
  [[2.25, 6, 6], [3.05, 7, 6], [3.75, 8, 6], [4.35, 9, 6], [FREEZE, 22, 4]],
  [[0, 1.5], [GRIP, 1.5], [GRIP + 0.2, 3], [FREEZE - 0.1, 4], [FREEZE, 0]],
  [[0, 102], [2.25, 102], [2.3, 105, "out"], [2.6, 102.5], [3.05, 102.5], [3.1, 106, "out"], [3.4, 103], [3.75, 103],
   [3.8, 107, "out"], [4.1, 104], [4.35, 104], [4.4, 108, "out"], [FREEZE - 0.05, 106], [FREEZE + fr(2), 114, "out"], [DUR, 120]]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s00_coldopen_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
