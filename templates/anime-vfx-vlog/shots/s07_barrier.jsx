// S07 · Shibuya barrier. Source 2:58.8–3:03.4 (wide crossing). "Shibuya, perempatan Shibuya."
// At frame 72 time stops: white flash, the world inverts to a crimson negative, an original
// summoning circle draws itself across the crossing in perspective, a light pillar rises and
// "結界" slams in with the banner. At 5.4 s the barrier shatters and time resumes.
// @comp S07 barrier

var STOP = fr(72), BREAK = 5.4, DUR = 7.0;
var plateItem = footage(ROOT + "/media/crosswide.mov");
var circle = summoningCircleComp("S07 circle", DUR, { size: 2000, drawAt: STOP + fr(6), drawDur: 0.55, color: [1, 0.86, 0.5], weight: 1.9 });

var main = newComp("S07 barrier", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var REMAP = [[0, 0], [STOP, STOP], [BREAK, STOP + 0.001, "hold"], [DUR, STOP + (DUR - BREAK)]];
var plate = main.layers.add(plateItem);
remap(plate, REMAP, DUR);
plate.name = "Plate";
keys(plate.property("Audio").property("Audio Levels"), [[STOP - fr(1), [0, 0]], [STOP, [-60, -60]], [BREAK - fr(1), [-60, -60]], [BREAK + 0.2, [0, 0]]]);

// barrier world: crimson negative while time is stopped
var world = adjustment(main, "Barrier world", STOP + fr(1), BREAK);
fx(world, "Black & White", {});
fx(world, "Invert", {});
fx(world, "Tint", { "Map Black To": [0.03, 0.0, 0.02, 1], "Map White To": [0.82, 0.24, 0.22, 1] });
fx(world, "Levels", { "Input Black": 0.08, "Input White": 0.85, "Gamma": 0.85 });

// the circle on the street plane
var ground = main.layers.add(circle);
ground.name = "Summoning circle";
ground.threeDLayer = true;
ground.blendingMode = BlendingMode.ADD;
span(ground, STOP + fr(5), BREAK + fr(3));
setv(ground.transform, { "Position": [980, 800, 0], "X Rotation": 64 });
keys(ground.transform.property("Scale"), [[STOP + fr(5), [40, 40, 40], "out"], [STOP + 0.8, [125, 125, 125], "both"], [BREAK, [134, 134, 134]]]);
keys(ground.transform.property("Opacity"), [[STOP + fr(5), 0], [STOP + fr(8), 100], [BREAK, 100], [BREAK + fr(3), 0]]);

var pillar = solid(main, "Light pillar", [0, 0, 0]);
span(pillar, STOP + 0.5, BREAK + fr(3));
fx(pillar, "Gradient Ramp", { "Start of Ramp": [980, 830], "Start Color": [1, 0.55, 0.4, 1], "End of Ramp": [980, 80], "End Color": [0, 0, 0, 1] });
var pm = pillar.Masks.addProperty("Mask");
var ps = new Shape();
ps.vertices = [[640, 0], [1320, 0], [1260, 880], [700, 880]];
ps.closed = true;
pm.property("Mask Path").setValue(ps);
pm.property("Mask Feather").setValue([160, 40]);
pillar.blendingMode = BlendingMode.ADD;
keys(pillar.transform.property("Opacity"), [[STOP + 0.5, 0], [STOP + 0.9, 70, "in"], [BREAK - 0.2, 60], [BREAK + fr(3), 0]]);
particles(main, "Rising motes", STOP + 0.6, BREAK, {
  "Birth Rate": 1.6, "Longevity (sec)": 1.4, "Producer/Position": [980, 840], "Producer/Radius X": 520, "Producer/Radius Y": 110,
  "Physics/Animation": 2, "Physics/Velocity": 1.0, "Physics/Gravity": -0.45, "Particle/Particle Type": 3,
  "Particle/Birth Size": 0.1, "Particle/Death Size": 0.03, "Particle/Max Opacity": 90,
  "Particle/Birth Color": [1, 0.85, 0.7, 1], "Particle/Death Color": [1, 0.25, 0.15, 1], "Random Seed": 12
});
shockwave(main, "Barrier ring", STOP + fr(6), [980, 830], { color: [1, 0.45, 0.3], width: 70, dur: 0.6, size: 3600, squash: 0.28 });

// time-stop flash and the break
var stopFlash = solid(main, "Stop flash", [1, 1, 1]);
span(stopFlash, STOP, STOP + fr(2));
keys(stopFlash.transform.property("Opacity"), [[STOP, 100], [STOP + fr(2), 0]]);
var breakFlash = solid(main, "Break flash", [1, 0.95, 0.9]);
span(breakFlash, BREAK, BREAK + fr(5));
keys(breakFlash.transform.property("Opacity"), [[BREAK, 100], [BREAK + fr(5), 0, "in"]]);
particles(main, "Barrier shards", BREAK, BREAK + 1.2, {
  "Birth Rate": [[BREAK, 10], [BREAK + fr(4), 0]], "Longevity (sec)": 1.0, "Producer/Position": [960, 520], "Producer/Radius X": 900, "Producer/Radius Y": 500,
  "Physics/Animation": 1, "Physics/Velocity": 1.6, "Physics/Gravity": 1.2, "Particle/Particle Type": 7,
  "Particle/Birth Size": 0.35, "Particle/Death Size": 0.2, "Particle/Max Opacity": 85,
  "Particle/Birth Color": [1, 0.7, 0.65, 1], "Particle/Death Color": [1, 0.3, 0.25, 1], "Random Seed": 21
});

// lettering
sfxText(main, "結界", [960, 360], STOP + 1.0, { size: 300, rotation: 0, fill: [1, 0.92, 0.85], stroke: [0.7, 0.05, 0.05], outer: [0.08, 0.0, 0.02], hold: 1.6, slam: 220, tracking: 60 });
techniqueBanner(main, "結界・渋谷交差点", "BARRIER: PERSIMPANGAN SHIBUYA", STOP + 1.35, 2.0, { y: 860, edge: [1, 0.45, 0.35], band: [0.06, 0.0, 0.02], size: 104 });
sfxText(main, "キィン", [1500, 200], STOP + fr(1), { size: 120, rotation: 6, fill: [1, 1, 1], stroke: [0.4, 0.45, 0.6], hold: 0.6, slam: 170 });

cameraRig(main, [[STOP, 10, 6], [STOP + 1.0, 22, 4], [BREAK, 30, 3.5]], null,
  [[0, 101], [STOP, 101], [STOP + fr(2), 107, "out"], [BREAK - 0.05, 112], [BREAK + fr(2), 100, "out"], [DUR, 101]]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s07_barrier_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
