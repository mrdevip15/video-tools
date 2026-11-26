// S04 · Finger gun. Source 1:48.2–1:51.1. "Oke, mari kita mulai hari ini." He aims a finger
// gun at the lens (frames 45–69) while a spiral energy ball charges at the fingertip and the
// technique banner slides in. He thrusts at frame 72: the ball rushes the lens and the frame
// whites out. His own "Bang!" (said at frame 84) is moved up to land on the blast.
// @comp S04 finger gun

var DUR = 86 / FPS;
var AIM = fr(45), FIRE = fr(72), WHITE = fr(79);
var muzzle = [[fr(42), [300, 420]], [fr(45), [326, 394]], [fr(48), [312, 408]], [fr(51), [336, 384]], [fr(57), [336, 384]],
  [fr(63), [336, 432]], [fr(66), [336, 432]], [fr(69), [336, 456]], [FIRE, [380, 600]]];

var plateItem = footage(ROOT + "/media/finger.mov");
var ball = energyBallComp("S04 energy ball", DUR, { size: 640 });

var main = newComp("S04 finger gun", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var bg = main.layers.add(plateItem);
bg.name = "Plate";
keys(bg.property("Audio").property("Audio Levels"), [[FIRE - fr(2), [0, 0]], [FIRE, [-60, -60]]]);
var bang = main.layers.add(plateItem);
bang.name = "Bang voice (moved 12 frames earlier)";
bang.startTime = -fr(12);
bang.enabled = false;
keys(bang.property("Audio").property("Audio Levels"), [[FIRE - fr(1), [-60, -60]], [FIRE, [2, 2]]]);

var dim = solid(main, "Room dim", [0.0, 0.02, 0.08]);
keys(dim.transform.property("Opacity"), [[AIM, 0], [fr(68), 50, "in"], [FIRE, 60]]);
var blue = roomLight(main, "Room light blue", [340, 420], 1100, [0.2, 0.45, 1], [[AIM, 0], [fr(68), 65, "in"], [FIRE, 90]]);
var gather = speedLines(main, "Gather lines", [336, 420], AIM + fr(4), FIRE + fr(2), { color: "white", density: 8, clear: 260, thin: 178 });
keys(gather.transform.property("Opacity"), [[AIM + fr(4), 0], [fr(66), 26, "in"]]);
keys(gather.transform.property("Position"), muzzle);

// ---- the charge
var b = main.layers.add(ball);
b.name = "Energy ball";
b.blendingMode = BlendingMode.ADD;
span(b, AIM, DUR);
keys(b.transform.property("Position"), muzzle);
keys(b.transform.property("Scale"), [[AIM, [0, 0], "out"], [fr(52), [34, 34]], [fr(69), [58, 58], "in"], [FIRE, [70, 70]], [FIRE + fr(5), [900, 900], "in"]]);
b.transform.property("Scale").expression = "var w = (time < " + FIRE + ") ? 1 + 0.07 * Math.sin(time * 55) : 1; value * w";
particles(main, "Inward spark", AIM, FIRE, {
  "Birth Rate": 1.2, "Longevity (sec)": 0.35, "Producer/Position": [336, 410], "Producer/Radius X": 170, "Producer/Radius Y": 170,
  "Physics/Animation": 6, "Physics/Velocity": -0.8, "Physics/Gravity": 0, "Particle/Particle Type": 1,
  "Particle/Birth Size": 0.2, "Particle/Death Size": 0.04, "Particle/Max Opacity": 100,
  "Particle/Birth Color": [0.85, 0.95, 1, 1], "Particle/Death Color": [0.2, 0.5, 1, 1], "Random Seed": 7
});
lightning(main, "Ball crackle", fr(52), FIRE, { fromKeys: muzzle, toKeys: muzzle, toOffset: [150, -90], seed: 4, rate: 15, duty: 0.6, core: 1.5, glow: 20, color: [0.45, 0.75, 1] });
lightning(main, "Ball crackle 2", fr(58), FIRE, { fromKeys: muzzle, toKeys: muzzle, toOffset: [-120, 130], seed: 9, rate: 15, duty: 0.5, core: 1.3, glow: 18, color: [0.55, 0.8, 1] });

techniqueBanner(main, "必殺・指鉄砲!!", "JURUS PISTOL JARI", fr(50), fr(22), { y: 760, edge: [0.4, 0.82, 1] });

// ---- fire: the ball rushes the lens, rays, ring, white-out
shockwave(main, "Fire ring", FIRE, [380, 600], { color: [0.6, 0.85, 1], width: 90, dur: 0.3, size: 3200, squash: 1 });
var rays = speedLines(main, "Fire rays", [380, 600], FIRE, DUR, { color: "white", density: 4, clear: 120, thin: 120, posterize: 30 });
keys(rays.transform.property("Opacity"), [[FIRE, 100], [WHITE, 100]]);
var white = solid(main, "White-out", [1, 1, 1]);
span(white, FIRE + fr(2), DUR);
keys(white.transform.property("Opacity"), [[FIRE + fr(2), 0], [WHITE, 100, "in"]]);
sfxText(main, "バンッ!!", [1300, 330], FIRE + fr(1), { size: 230, rotation: -8, fill: [0.75, 0.92, 1], stroke: [0.05, 0.2, 0.75], hold: 0.42, slam: 240 });

cameraRig(main, [[FIRE, 34, 3.5]], [[AIM, 0], [fr(68), 4], [FIRE, 0]],
  [[0, 101], [AIM, 101], [FIRE - fr(1), 106, "in"], [FIRE + fr(2), 116, "out"], [DUR, 120]], [600, 520]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s04_finger_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
