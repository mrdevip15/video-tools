// S11c · First attempt. Source 14:18.5–14:23.5. The claw lifts the box crackling with
// lightning; at 3.5 s the box drops: a white flash, the colour drains, vertical gloom lines
// fall from the top and "ガーン!!" lands.
// @comp S11c first try

var DUR = 5.0, DROP = 3.5;
var claw = [[0, [950, 200]], [1.0, [935, 220]], [2.0, [760, 220]], [2.67, [700, 200]], [3.0, [820, 150]], [3.5, [800, 150]]];
var plateItem = footage(ROOT + "/media/arcade_try.mov");
var main = newComp("S11c first try", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var plate = main.layers.add(plateItem);
plate.name = "Plate";

var blue = roomLight(main, "Claw light", [900, 260], 900, [0.25, 0.5, 1], [[0.2, 0], [0.6, 55], [DROP - 0.1, 60], [DROP, 0]]);
lightning(main, "Claw arc 1", 0.3, DROP, { fromKeys: claw, toKeys: claw, fromOffset: [-110, -40], toOffset: [-60, 300], seed: 2, duty: 0.55, color: [0.45, 0.75, 1] });
lightning(main, "Claw arc 2", 0.5, DROP, { fromKeys: claw, toKeys: claw, fromOffset: [110, -40], toOffset: [80, 300], seed: 6, duty: 0.5, color: [0.55, 0.8, 1] });
lightning(main, "Claw arc 3", 1.0, DROP, { fromKeys: claw, toKeys: claw, fromOffset: [0, -120], toOffset: [240, 60], seed: 9, duty: 0.35, color: [0.7, 0.9, 1] });
sfxText(main, "ビリビリ", [1450, 260], 0.6, { size: 110, rotation: 7, fill: [0.8, 0.94, 1], stroke: [0.1, 0.3, 0.8], hold: 1.6, slam: 170 });

// the drop
var flash = solid(main, "Drop flash", [1, 1, 1]);
span(flash, DROP, DROP + fr(2));
var drain = adjustment(main, "Drain", DROP, DUR);
fx(drain, "Hue/Saturation", { "Master Saturation": [[DROP, 0], [DROP + 0.3, -85]], "Master Lightness": [[DROP, 0], [DROP + 0.3, -12]] });
var gloom = motionStreaks(main, "Gloom lines", DROP + fr(2), DUR, { vertical: true, density: 5, thin: 150, speed: 2500 });
gloom.blendingMode = BlendingMode.MULTIPLY;
fx(gloom, "Invert", {});
var gm = gloom.Masks.addProperty("Mask");
var gs = new Shape();
gs.vertices = [[0, 0], [3000, 0], [3000, 1700], [0, 1700]];
gs.closed = true;
gm.property("Mask Path").setValue(gs);
gm.property("Mask Feather").setValue([0, 500]);
keys(gloom.transform.property("Opacity"), [[DROP + fr(2), 0], [DROP + 0.4, 70]]);
sfxText(main, "ガーン!!", [1340, 360], DROP + fr(2), { size: 230, rotation: -6, fill: [0.9, 0.92, 1], stroke: [0.15, 0.15, 0.35], outer: [0.03, 0.03, 0.08], hold: DUR - DROP - fr(4), slam: 230 });

cameraRig(main, [[DROP, 26, 4]], [[0, 0], [0.4, 3], [DROP - 0.05, 4], [DROP, 0]], [[0, 102], [DROP, 104], [DROP + fr(2), 110, "out"], [DUR, 106]]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s11c_try_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
