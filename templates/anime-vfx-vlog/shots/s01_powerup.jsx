// S01 · Power-up. Source 0:18.6–0:25.0. "Day 2, what's up?" — hands gather at the chest
// (charge, frames 24–47), arms fling wide (burst, frame 48), gold aura holds through
// "Let's start the day" and settles before "Mari kita mulai hari ini".
// @track mattes/s01_powerup_track.json
// @comp S01 power-up

var DUR = 192 / FPS;
var CHARGE = fr(24), BURST = fr(48), SETTLE = fr(150), END_FX = fr(180);
var chest = [trackAt("chestX", 48), trackAt("chestY", 48) + 30];
var hands = [trackAt("chestX", 40), trackAt("chestY", 40) + 120];

var plate = footage(ROOT + "/media/s01_powerup.mov");
var matte = footage(ROOT + "/mattes/s01_powerup_matte.mp4");

var subject = subjectComp("S01 subject", plate, matte, DUR);
var aura = auraComp("S01 aura gold", matte, DUR, { grow: 24, lift: 58, palette: PALETTE_GOLD, speed: 1.15, size: 42, seed: 5, reach: 115, gaps: 0.16 });
var charge = auraComp("S01 aura charge", matte, DUR, { grow: 16, lift: 30, palette: PALETTE_BLUE, speed: 0.7, size: 36, seed: 9, reach: 70 });

var main = newComp("S01 power-up", DUR);
main.motionBlur = true;
main.shutterAngle = 180;

// ---- background plate: the room darkens as the power gathers
var bg = main.layers.add(plate);
bg.name = "Plate";
fx(bg, "Radial Blur", { "Type": 2, "Center": chest, "Amount": [[BURST, 0], [BURST + fr(1), 42], [fr(62), 0, "in"]] });

var dim = solid(main, "Room dim", [0.02, 0.01, 0.03]);
keys(dim.transform.property("Opacity"), [[CHARGE, 0], [fr(47), 38, "in"], [BURST, 62], [SETTLE, 55], [END_FX, 0, "both"]]);

var blueRoom = roomLight(main, "Room light blue", hands, 900, [0.22, 0.42, 1], [[CHARGE, 0], [fr(46), 42, "in"], [BURST + fr(1), 0]]);
var goldRoom = roomLight(main, "Room light gold", chest, 1050, [1, 0.5, 0.12], [[fr(47), 0], [BURST, 70], [fr(58), 36], [SETTLE, 30], [END_FX, 0, "both"]]);
goldRoom.transform.property("Opacity").expression = "value * (0.82 + 0.18 * noise([time * 9, 1]))";

var gather = speedLines(main, "Charge lines", hands, fr(26), BURST, { color: "white", density: 7, clear: 320, thin: 170 });
keys(gather.transform.property("Opacity"), [[fr(26), 0], [fr(46), 38, "in"]]);

var chargeLayer = main.layers.add(charge);
chargeLayer.name = "Aura charge";
chargeLayer.blendingMode = BlendingMode.ADD;
span(chargeLayer, fr(24), fr(56));
fx(chargeLayer, "Posterize Time", { "Frame Rate": 12 });
keys(chargeLayer.transform.property("Opacity"), [[fr(24), 0], [fr(46), 85, "in"], [fr(56), 0]]);

var auraLayer = main.layers.add(aura);
auraLayer.name = "Aura gold";
auraLayer.blendingMode = BlendingMode.ADD;
span(auraLayer, fr(47), DUR);
fx(auraLayer, "Posterize Time", { "Frame Rate": 12 });
setv(auraLayer.transform, { "Anchor Point": [960, 1080], "Position": [960, 1080] });
keys(auraLayer.transform.property("Scale"), [[BURST, [125, 125], "out"], [fr(62), [100, 100], "both"]]);
keys(auraLayer.transform.property("Opacity"), [[fr(47), 0], [BURST + fr(1), 100], [fr(70), 92], [SETTLE, 85], [END_FX, 0, "both"]]);

particles(main, "Embers behind", BURST, DUR, {
  "Birth Rate": [[BURST, 2.4], [SETTLE, 1.4], [END_FX, 0]], "Longevity (sec)": 1.5,
  "Producer/Position": [chest[0], 1010], "Producer/Radius X": 420, "Producer/Radius Y": 60,
  "Physics/Animation": 2, "Physics/Velocity": 1.3, "Physics/Gravity": -0.55, "Physics/Resistance": 0.4,
  "Particle/Particle Type": 3, "Particle/Birth Size": 0.12, "Particle/Death Size": 0.04, "Particle/Size Variation": 60,
  "Particle/Max Opacity": 90, "Particle/Birth Color": [1, 0.92, 0.55, 1], "Particle/Death Color": [1, 0.32, 0.02, 1], "Random Seed": 3
});

// ---- the subject, rim-lit by the power
var subj = main.layers.add(subject);
subj.name = "Subject";
fx(subj, "Exposure", { "Master/Exposure": [[fr(47), 0], [BURST + fr(1), 0.9], [fr(56), 0.12, "in"], [END_FX, 0]] });
fx(subj, "Glow", {
  "Glow Based On": 1, "Glow Threshold": 40, "Glow Radius": 26, "Glow Colors": 2, "Composite Original": 2,
  "Color A": [0.7, 0.86, 1, 1], "Color B": [0.15, 0.35, 1, 1],
  "Glow Intensity": [[CHARGE, 0], [fr(46), 1.1, "in"], [BURST + fr(1), 0]]
});
fx(subj, "Glow", {
  "Glow Based On": 1, "Glow Threshold": 40, "Glow Radius": 30, "Glow Colors": 2, "Composite Original": 2,
  "Color A": [1, 0.9, 0.55, 1], "Color B": [1, 0.45, 0.05, 1],
  "Glow Intensity": [[fr(47), 0], [BURST + fr(1), 2.2], [fr(62), 1.15, "both"], [SETTLE, 1.0], [END_FX, 0, "both"]]
});
var wrap = roomLight(main, "Light on subject", chest, 800, [1, 0.6, 0.2], [[fr(47), 0], [BURST, 30], [fr(60), 9], [SETTLE, 8], [END_FX, 0]]);

// ---- charge crackle between the hands
lightning(main, "Charge arc", fr(30), BURST, { from: ["chestX", "chestY", -110, 140], to: ["chestX", "chestY", 120, 120], f0: 30, f1: 48, seed: 3, rate: 15, duty: 0.7, core: 1.8, glow: 26, color: [0.4, 0.68, 1] });
lightning(main, "Charge arc 2", fr(38), BURST, { from: ["chestX", "chestY", -60, 60], to: ["chestX", "chestY", 70, 190], f0: 38, f1: 48, seed: 6, rate: 15, duty: 0.6, core: 1.5, glow: 22, color: [0.55, 0.78, 1] });

// ---- burst
var core = main.layers.addShape();
core.name = "Burst core";
span(core, BURST, BURST + fr(14));
var cg = core.property("Contents").addProperty("ADBE Vector Group");
setv(cg.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [360, 360] });
setv(cg.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": [1, 0.97, 0.85, 1] });
setv(core.transform, { "Position": chest });
keys(core.transform.property("Scale"), [[BURST, [40, 40], "out"], [BURST + fr(14), [520, 520]]]);
keys(core.transform.property("Opacity"), [[BURST, 100], [BURST + fr(3), 90], [BURST + fr(14), 0, "in"]]);
fx(core, "Fast Box Blur", { "Blur Radius": 70 });
fx(core, "Radial Light Burst", { "Center": [960, 540], "Intensity": 160, "Ray Length": 70 });
core.blendingMode = BlendingMode.ADD;

shockwave(main, "Shockwave 1", BURST + fr(1), chest, { color: [1, 0.9, 0.62], width: 120, dur: 0.42, size: 2800, squash: 0.58 });
shockwave(main, "Shockwave 2", BURST + fr(4), chest, { color: [0.55, 0.78, 1], width: 55, dur: 0.6, size: 3000, squash: 0.5 });

lightning(main, "Arc left", BURST + fr(3), END_FX, { from: ["chestX", "chestY", -160, -70], to: ["chestX", "chestY", -360, 380], f0: 50, f1: 180, seed: 2, duty: 0.45, color: [0.45, 0.72, 1] });
lightning(main, "Arc right", BURST + fr(5), END_FX, { from: ["chestX", "chestY", 150, -90], to: ["chestX", "chestY", 360, 330], f0: 52, f1: 180, seed: 5, duty: 0.42, color: [0.45, 0.72, 1] });
lightning(main, "Arc crown", BURST + fr(8), SETTLE, { from: ["chestX", "chestY", -90, -300], to: ["chestX", "chestY", 140, -360], f0: 56, f1: 150, seed: 8, duty: 0.3, core: 2, glow: 30, color: [0.6, 0.82, 1] });

particles(main, "Burst sparks", BURST, BURST + 1.3, {
  "Birth Rate": [[BURST, 9], [BURST + fr(5), 0]], "Longevity (sec)": 0.9,
  "Producer/Position": chest, "Producer/Radius X": 60, "Producer/Radius Y": 60,
  "Physics/Animation": 1, "Physics/Velocity": 3.6, "Physics/Gravity": 0.5, "Physics/Resistance": 1.6,
  "Particle/Particle Type": 1, "Particle/Birth Size": 0.3, "Particle/Death Size": 0.05,
  "Particle/Max Opacity": 100, "Particle/Birth Color": [1, 1, 0.85, 1], "Particle/Death Color": [1, 0.45, 0.05, 1], "Random Seed": 11
});

// ---- manga impact: black focus lines, one white frame, three ink frames
var impactLines = speedLines(main, "Impact lines", chest, BURST, BURST + fr(6), { color: "black", density: 5, clear: 260, thin: 120, posterize: 30 });
impactFrames(main, BURST, 3);

// ---- lettering
sfxText(main, "ゴゴゴ", [1560, 300], fr(28), { size: 120, rotation: 8, fill: [0.86, 0.94, 1], stroke: [0.1, 0.24, 0.72], hold: 0.42 });
keys(impactLines.transform.property("Opacity"), [[BURST + fr(3), 100], [BURST + fr(6), 0]]);
sfxText(main, "ドンッ!!", [600, 250], fr(52), { size: 200, rotation: -10, hold: 1.25 });

// ---- camera and finish
cameraRig(main,
  [[BURST, 28, 3.0], [fr(53), 12, 5]],
  [[CHARGE, 0], [fr(47), 6], [BURST, 0], [SETTLE, 2.4], [END_FX, 0]],
  [[0, 102], [BURST, 102], [BURST + fr(2), 110, "out"], [fr(66), 104, "both"], [DUR, 103]]);
finish(main, { grain: 0.4 });

// ---- sound: dialogue from the plate, original effects stem from scripts/sfx.py
var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s01_powerup_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
keys(bg.property("Audio").property("Audio Levels"), [[BURST - fr(2), [0, 0]], [BURST, [-4, -4]], [BURST + 0.6, [-4, -4]], [BURST + 1.1, [0, 0]]]);
