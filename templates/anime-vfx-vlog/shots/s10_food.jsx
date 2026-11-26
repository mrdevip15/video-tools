// S10 · Food reveal. Source 13:47.7–13:51.4. The two ramen bowls light up like an anime food
// reveal: golden god rays fan out from the table, the bowls bloom, sparkles drift up through
// stylised steam and "キラキラ" twinkles in.
// @comp S10 food

var DUR = 3.7, LIT = 0.25;
var bowls = [[0, [900, 520]], [1.0, [960, 560]], [1.5, [1050, 600]], [2.5, [1050, 600]], [3.0, [930, 540]], [DUR, [930, 540]]];
var plateItem = footage(ROOT + "/media/food.mov");
var main = newComp("S10 food", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var plate = main.layers.add(plateItem);
plate.name = "Plate";
fx(plate, "Glow", { "Glow Threshold": 78, "Glow Radius": 36, "Glow Intensity": [[LIT, 0], [LIT + 0.3, 0.35]] });
fx(plate, "Hue/Saturation", { "Master Saturation": [[LIT, 0], [LIT + 0.3, 18]] });

var warm = roomLight(main, "Warm light", [930, 540], 900, [1, 0.72, 0.3], [[LIT, 0], [LIT + 0.3, 26], [DUR, 22]]);
keys(warm.Effects.property("Gradient Ramp").property("Start of Ramp"), bowls);
var rays = speedLines(main, "God rays", [930, 540], LIT, DUR, { color: "white", density: 2.6, clear: 60, feather: 300, thin: 120, posterize: 10 });
fx(rays, "Tint", { "Map Black To": [0, 0, 0, 1], "Map White To": [1, 0.85, 0.5, 1] });
keys(rays.transform.property("Position"), bowls);
keys(rays.transform.property("Opacity"), [[LIT, 0], [LIT + 0.25, 30], [DUR, 24]]);
rays.transform.property("Rotation").expression = "time * 6";

// stylised steam wisps above the bowls
var steam = solid(main, "Steam", [0, 0, 0]);
span(steam, LIT, DUR);
fx(steam, "Fractal Noise", { "Fractal Type": 2, "Noise Type": 3, "Contrast": 150, "Brightness": -25,
  "Transform/Uniform Scaling": 0, "Transform/Scale Width": 40, "Transform/Scale Height": 120,
  "Transform/Offset Turbulence": "=[960, 540 + time * 260]", "Evolution": "=time * 180" });
fx(steam, "Turbulent Displace", { "Amount": 60, "Size": 80, "Evolution": "=time * 200" });
var sm = steam.Masks.addProperty("Mask");
var ss = new Shape();
ss.vertices = [[600, 80], [1300, 80], [1250, 500], [650, 500]];
ss.closed = true;
sm.property("Mask Path").setValue(ss);
sm.property("Mask Feather").setValue([200, 200]);
steam.blendingMode = BlendingMode.SCREEN;
keys(steam.transform.property("Opacity"), [[LIT, 0], [LIT + 0.4, 30]]);

particles(main, "Food sparkles", LIT, DUR, {
  "Birth Rate": 0.7, "Longevity (sec)": 1.2, "Producer/Position": [930, 520], "Producer/Radius X": 420, "Producer/Radius Y": 160,
  "Physics/Animation": 2, "Physics/Velocity": 0.6, "Physics/Gravity": -0.3, "Particle/Particle Type": 5,
  "Particle/Birth Size": 0.3, "Particle/Death Size": 0.05, "Particle/Max Opacity": 100,
  "Particle/Birth Color": [1, 1, 0.9, 1], "Particle/Death Color": [1, 0.8, 0.4, 1], "Random Seed": 33
});
glint(main, "Egg glint", [[LIT + 0.1, [700, 470]], [1.0, [760, 520]], [1.5, [850, 560]]], LIT + 0.15, 0.5, { size: 220, tint: [1, 0.9, 0.6] });
glint(main, "Broth glint", [[LIT + 0.5, [1200, 520]], [1.5, [1300, 580]], [2.0, [1310, 585]]], LIT + 0.7, 0.45, { size: 180, tint: [1, 0.9, 0.6] });
sfxText(main, "キラキラ", [1520, 230], LIT + 0.2, { size: 120, rotation: 7, fill: [1, 0.96, 0.7], stroke: [0.85, 0.45, 0.05], hold: DUR - LIT - 0.4, slam: 160 });

cameraRig(main, [[LIT, 6, 6]], null, [[0, 100], [LIT, 100], [LIT + fr(3), 104, "out"], [DUR, 108]], [930, 540]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s10_food_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
