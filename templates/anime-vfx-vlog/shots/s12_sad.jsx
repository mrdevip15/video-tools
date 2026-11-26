// S12 · "Sedih, ya?" Source 16:09.9–16:14.5. From 0.9 s the street drains to a cold blue while
// he keeps a little colour, vertical gloom lines fall behind him, a cartoon rain cloud hangs
// over his head and "ズーン" (gloom) settles in.
// @track mattes/sad_track.json
// @comp S12 sad

var DUR = 4.6, GLOOM = 0.9;
var plate = footage(ROOT + "/media/sad.mov");
var matte = footage(ROOT + "/mattes/sad_matte.mp4");
var subject = subjectComp("S12 subject", plate, matte, DUR);

var main = newComp("S12 sad", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var bg = main.layers.add(plate);
bg.name = "Plate";
fx(bg, "Hue/Saturation", { "Master Saturation": [[GLOOM, 0], [GLOOM + 0.4, -75]], "Master Lightness": [[GLOOM, 0], [GLOOM + 0.4, -22]] });
var cold = solid(main, "Cold tint", [0.25, 0.35, 0.75]);
cold.blendingMode = BlendingMode.MULTIPLY;
keys(cold.transform.property("Opacity"), [[GLOOM, 0], [GLOOM + 0.4, 55]]);
var gloom = motionStreaks(main, "Gloom lines", GLOOM + 0.1, DUR, { vertical: true, density: 6, thin: 150, speed: 1800 });
gloom.blendingMode = BlendingMode.MULTIPLY;
fx(gloom, "Invert", {});
keys(gloom.transform.property("Opacity"), [[GLOOM + 0.1, 0], [GLOOM + 0.5, 55]]);

var subj = main.layers.add(subject);
subj.name = "Subject";
fx(subj, "Hue/Saturation", { "Master Saturation": [[GLOOM, 0], [GLOOM + 0.4, -35]] });
fx(subj, "Tint", { "Map Black To": [0.02, 0.03, 0.1, 1], "Map White To": [0.85, 0.9, 1, 1], "Amount to Tint": [[GLOOM, 0], [GLOOM + 0.4, 25]] });

// gloom lines across the top of his face (in front)
var faceLines = motionStreaks(main, "Face gloom", GLOOM + 0.2, DUR, { vertical: true, density: 9, thin: 140, speed: 900 });
faceLines.blendingMode = BlendingMode.MULTIPLY;
fx(faceLines, "Invert", {});
var fm = faceLines.Masks.addProperty("Mask");
var fsh = new Shape();
fsh.vertices = [[1370, 1080], [1630, 1080], [1630, 1250], [1370, 1250]];
fsh.closed = true;
fm.property("Mask Path").setValue(fsh);
fm.property("Mask Feather").setValue([60, 120]);
var facePos = [];
for (var ff = 0; ff <= 138; ff += 6) facePos.push([fr(ff), [trackAt("chestX", ff) + 10, 540]]);
keys(faceLines.transform.property("Position"), facePos);
keys(faceLines.transform.property("Opacity"), [[GLOOM + 0.2, 0], [GLOOM + 0.6, 70]]);

// the rain cloud
var cloud = main.layers.addShape();
cloud.name = "Rain cloud";
span(cloud, GLOOM + 0.15, DUR);
var puffs = [[-120, 10, 170], [-30, -40, 210], [80, -10, 190], [160, 20, 140], [20, 40, 260]];
for (var i = 0; i < puffs.length; i++) {
  var g = cloud.property("Contents").addProperty("ADBE Vector Group");
  setv(g.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [puffs[i][2], puffs[i][2] * 0.72], "Position": [puffs[i][0], puffs[i][1]] });
  setv(g.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": [0.32, 0.34, 0.42, 1] });
}
var cloudPos = [];
for (var f = 0; f <= 138; f += 6) cloudPos.push([fr(f), [trackAt("chestX", f) + 10, 78 + 6 * Math.sin(f / 7)]]);
keys(cloud.transform.property("Position"), cloudPos);
keys(cloud.transform.property("Scale"), [[GLOOM + 0.15, [0, 0], "out"], [GLOOM + 0.35, [110, 110], "both"], [GLOOM + 0.45, [100, 100]]]);
var rain = particles(main, "Cloud rain", GLOOM + 0.35, DUR, {
  "Birth Rate": 1.4, "Longevity (sec)": 0.5, "Producer/Position": [trackAt("chestX", 45), 110], "Producer/Radius X": 130, "Producer/Radius Y": 5,
  "Physics/Animation": 2, "Physics/Velocity": 2.4, "Physics/Gravity": 3, "Physics/Direction": 180, "Particle/Particle Type": 1,
  "Particle/Birth Size": 0.25, "Particle/Death Size": 0.2, "Particle/Max Opacity": 80,
  "Particle/Birth Color": [0.75, 0.85, 1, 1], "Particle/Death Color": [0.6, 0.75, 1, 1], "Random Seed": 14
});
rain.blendingMode = BlendingMode.SCREEN;
sfxText(main, "ズーン", [480, 300], GLOOM + 0.3, { size: 150, rotation: 0, fill: [0.55, 0.62, 0.85], stroke: [0.08, 0.1, 0.25], outer: [0.02, 0.02, 0.06], hold: DUR - GLOOM - 0.6, slam: 120 });

cameraRig(main, [[GLOOM, 4, 5]], null, [[0, 100], [GLOOM, 100], [DUR, 106, "in"]]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s12_sad_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
