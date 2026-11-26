// S02 · Episode title card, 3 s. Layers come from title/poster.html (design-poster skill),
// exported by title/export_layers.py. The Shibuya duotone pushes in, the red 2 slams down,
// 第 drops and 話 rises, the place line and title wipe on, light snow falls, a light sweep
// crosses the numeral before the cut.
// @comp S02 title

var DUR = 3.0;
var T = ROOT + "/title/title_";
var main = newComp("S02 title", DUR);
main.motionBlur = true;
main.shutterAngle = 180;

var photo = main.layers.add(footage(T + "photo.png"));
photo.name = "Photo";
keys(photo.transform.property("Position"), [[0, [1060, 540], "out"], [fr(6), [960, 540], "both"], [DUR, [940, 540]]]);
keys(photo.transform.property("Scale"), [[0, [114, 114]], [fr(6), [104, 104], "both"], [DUR, [100, 100]]]);
fx(photo, "Directional Blur", { "Direction": 90, "Blur Length": [[0, 120], [fr(6), 0, "in"]] });

var snow = adjustment(main, "Snow");
fx(snow, "Snowfall", { "Flakes": 1800, "Size": 2.2, "Speed": 60, "Wind": 18, "Opacity": 70, "Composite With Original": 1 });

var two = main.layers.add(footage(T + "hero.png"));
two.name = "Numeral 2";
span(two, fr(6), DUR);
setv(two.transform, { "Anchor Point": [1250, 470], "Position": [1250, 470] });
keys(two.transform.property("Scale"), [[fr(6), [260, 260], "out"], [fr(9), [92, 92], "both"], [fr(12), [103, 103], "both"], [fr(15), [100, 100]], [DUR, [104, 104]]]);
keys(two.transform.property("Rotation"), [[fr(6), -10, "out"], [fr(10), 1.5], [fr(14), 0]]);
keys(two.transform.property("Opacity"), [[fr(6), 0], [fr(7), 100]]);
fx(two, "Light Sweep", { "Center": [[fr(56), [900, 470]], [fr(76), [1650, 470], "in"]], "Direction": -30, "Width": 70, "Sweep Intensity": 90, "Edge Intensity": 60 });

var dai = main.layers.add(footage(T + "kanji1.png"));
dai.name = "Kanji 第";
span(dai, fr(9), DUR);
keys(dai.transform.property("Position"), [[fr(9), [960, 300], "out"], [fr(14), [960, 540], "both"], [DUR, [948, 544]]]);
keys(dai.transform.property("Opacity"), [[fr(9), 0], [fr(12), 100]]);
var wa = main.layers.add(footage(T + "kanji2.png"));
wa.name = "Kanji 話";
span(wa, fr(11), DUR);
keys(wa.transform.property("Position"), [[fr(11), [960, 780], "out"], [fr(16), [960, 540], "both"], [DUR, [972, 536]]]);
keys(wa.transform.property("Opacity"), [[fr(11), 0], [fr(14), 100]]);

var place = main.layers.add(footage(T + "place.png"));
place.name = "Place line";
span(place, fr(15), DUR);
fx(place, "Linear Wipe", { "Transition Completion": [[fr(15), 100], [fr(26), 0, "in"]], "Wipe Angle": 270, "Feather": 60 });
var title = main.layers.add(footage(T + "title.png"));
title.name = "Episode title";
span(title, fr(18), DUR);
fx(title, "Linear Wipe", { "Transition Completion": [[fr(18), 100], [fr(32), 0, "in"]], "Wipe Angle": 270, "Feather": 120 });
keys(title.transform.property("Position"), [[fr(18), [900, 540], "out"], [fr(32), [960, 540]]]);

var flash = solid(main, "Slam flash", [1, 0.95, 0.9]);
span(flash, fr(6), fr(9));
keys(flash.transform.property("Opacity"), [[fr(6), 70], [fr(9), 0]]);
flash.blendingMode = BlendingMode.ADD;

cameraRig(main, [[fr(7), 18, 5]], null, null);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s02_title_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
