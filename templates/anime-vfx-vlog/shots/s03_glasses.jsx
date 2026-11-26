// S03 · Glasses glint. Source 0:41.0–0:44.0. "Nggak apa-apa, fashionable." He pushes the
// glasses on (frames 70–77); as his hands leave (78) the room wipes to a pink anime backdrop
// behind him and the left lens flashes a four-point glint, then the right lens twinkles.
// @track mattes/glasses_track.json
// @comp S03 glasses

var DUR = 3.0;
var ON = fr(77), GLINT = fr(78);
var face = [965, 225];
var lensL = [[fr(77), [930, 208]], [fr(80), [920, 183]], [fr(83), [905, 173]], [fr(86), [910, 173]], [fr(90), [912, 172]]];
var lensR = [[fr(79), [1005, 238]], [fr(83), [985, 223]], [fr(86), [1000, 218]], [fr(90), [1002, 217]]];

var plate = footage(ROOT + "/media/glasses.mov");
var matte = footage(ROOT + "/mattes/glasses_matte.mp4");
var subject = subjectComp("S03 subject", plate, matte, DUR);

var main = newComp("S03 glasses", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var bg = main.layers.add(plate);
bg.name = "Plate";

// ---- anime backdrop, revealed by an iris from the face
var back = solid(main, "Backdrop", [0, 0, 0]);
span(back, ON - fr(1), DUR);
fx(back, "Gradient Ramp", { "Start of Ramp": face, "Start Color": [1, 0.62, 0.8, 1], "End of Ramp": [face[0] + 1300, face[1] + 500], "End Color": [0.3, 0.1, 0.52, 1], "Ramp Shape": 2 });
var iris = back.Masks.addProperty("Mask");
var irisShape = function (r) {
  var k = 0.5523 * r, s = new Shape();
  s.vertices = [[face[0], face[1] - r], [face[0] + r, face[1]], [face[0], face[1] + r], [face[0] - r, face[1]]];
  s.inTangents = [[-k, 0], [0, -k], [k, 0], [0, k]];
  s.outTangents = [[k, 0], [0, k], [-k, 0], [0, -k]];
  s.closed = true;
  return s;
};
var irisPath = iris.property("Mask Path");
irisPath.setValueAtTime(ON - fr(1), irisShape(10));
irisPath.setValueAtTime(ON + fr(4), irisShape(2300));
iris.property("Mask Feather").setValue([60, 60]);

var streaks = speedLines(main, "Backdrop streaks", face, ON, DUR, { color: "white", density: 5, clear: 260, thin: 160, posterize: 12 });
keys(streaks.transform.property("Opacity"), [[ON, 0], [ON + fr(4), 55]]);
particles(main, "Backdrop sparkles", ON, DUR, {
  "Birth Rate": 0.8, "Longevity (sec)": 1.2, "Producer/Position": face, "Producer/Radius X": 900, "Producer/Radius Y": 500,
  "Physics/Animation": 1, "Physics/Velocity": 0.25, "Physics/Gravity": 0, "Particle/Particle Type": 5,
  "Particle/Birth Size": 0.35, "Particle/Death Size": 0.05, "Particle/Max Opacity": 100,
  "Particle/Birth Color": [1, 1, 1, 1], "Particle/Death Color": [1, 0.7, 0.9, 1], "Random Seed": 4
});

// ---- subject over the backdrop, with a soft pink rim
var subj = main.layers.add(subject);
subj.name = "Subject";
span(subj, ON - fr(1), DUR);
fx(subj, "Glow", { "Glow Based On": 1, "Glow Threshold": 40, "Glow Radius": 22, "Glow Colors": 2, "Composite Original": 2,
  "Color A": [1, 0.85, 0.95, 1], "Color B": [1, 0.5, 0.8, 1], "Glow Intensity": [[ON, 0], [ON + fr(3), 1.2]] });

// ---- the glint
glint(main, "Glint left", lensL, GLINT, 0.36, { size: 300 });
glint(main, "Glint right", lensR, fr(81), 0.3, { size: 170 });
sfxText(main, "キラッ", [1330, 170], fr(79), { size: 110, rotation: 8, fill: [1, 1, 1], stroke: [0.95, 0.35, 0.65], outer: [0.35, 0.08, 0.3], hold: 0.55, slam: 180 });

cameraRig(main, [[GLINT, 7, 7]], null,
  [[0, 100], [ON, 100], [GLINT + fr(1), 108, "out"], [DUR, 111]], face);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s03_glasses_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
