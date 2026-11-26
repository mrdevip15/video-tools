// S11d · "Bisa, satu kali lagi." Source 14:28.6–14:32.8. The box rests on the bars; from 2.0 s
// cel-shaded flames rise along the bottom of frame, red focus lines lock onto the box and
// "もう一回!!" (one more time) slams in.
// @comp S11d one more

var DUR = 4.2, FIRE = 2.0;
var box = [800, 400];
var plateItem = footage(ROOT + "/media/arcade_plan.mov");
var main = newComp("S11d one more", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var plate = main.layers.add(plateItem);
plate.name = "Plate";

var dim = solid(main, "Heat dim", [0.15, 0.02, 0.0]);
dim.blendingMode = BlendingMode.MULTIPLY;
fx(dim, "Gradient Ramp", { "Start of Ramp": [960, 1080], "Start Color": [0.55, 0.1, 0.02, 1], "End of Ramp": [960, 200], "End Color": [1, 1, 1, 1] });
keys(dim.transform.property("Opacity"), [[FIRE - 0.1, 0], [FIRE + 0.2, 100]]);

// flames from the bottom edge: a full-frame matte ramp shapes the aura comp
var flameMatte = newComp("S11d flame matte", DUR);
var fm = solid(flameMatte, "Ramp", [0, 0, 0]);
fx(fm, "Gradient Ramp", { "Start of Ramp": [960, 1080], "Start Color": [1, 1, 1, 1], "End of Ramp": [960, 640], "End Color": [0, 0, 0, 1] });
var flames = auraComp("S11d flames", flameMatte, DUR, { grow: 0, lift: 0, palette: PALETTE_GOLD, speed: 1.4, size: 38, seed: 31, reach: 160, gaps: 0.12 });
var fl = main.layers.add(flames);
fl.name = "Bottom flames";
fl.blendingMode = BlendingMode.ADD;
span(fl, FIRE, DUR);
fx(fl, "Posterize Time", { "Frame Rate": 12 });
keys(fl.transform.property("Position"), [[FIRE, [960, 900], "out"], [FIRE + 0.25, [960, 560], "both"]]);

var lines = speedLines(main, "Lock lines", box, FIRE, DUR, { color: "white", density: 6, clear: 300, thin: 170 });
fx(lines, "Tint", { "Map Black To": [0, 0, 0, 1], "Map White To": [1, 0.5, 0.25, 1] });
keys(lines.transform.property("Opacity"), [[FIRE, 0], [FIRE + 0.2, 60]]);
sfxText(main, "もう一回!!", [1380, 250], FIRE + fr(3), { size: 180, rotation: -7, fill: [1, 0.95, 0.6], stroke: [0.85, 0.15, 0.05], hold: DUR - FIRE - fr(6), slam: 230 });

cameraRig(main, [[FIRE, 18, 4]], [[FIRE, 0], [FIRE + 0.3, 3], [DUR, 3]], [[0, 101], [FIRE, 101], [FIRE + fr(2), 107, "out"], [DUR, 110]]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s11d_again_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
