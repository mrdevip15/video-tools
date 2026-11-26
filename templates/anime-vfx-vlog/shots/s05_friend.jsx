// S05 · Thumbs-up and train. Source 2:00.8–2:03.0 then 2:09.0–2:11.0. The friend's double
// thumbs-up (frames 40–56) gets a warm sunburst, glints on both thumbs and "グッ!! / MANTAP!".
// The camera's own whip at frame 62 carries into the train doors with motion streaks.
// @comp S05 thumbs up

var CUT = fr(66);
var DUR = CUT + 2.0;
var UP = fr(40);
var thumbL = [[fr(40), [880, 660]], [fr(42), [855, 645]], [fr(48), [720, 720]], [fr(54), [795, 690]], [fr(58), [740, 600]]];
var thumbR = [[fr(40), [1280, 590]], [fr(42), [1290, 555]], [fr(48), [1320, 705]], [fr(54), [1470, 690]], [fr(58), [1400, 560]]];

var friend = footage(ROOT + "/media/friend.mov");
var train = footage(ROOT + "/media/train.mov");
var main = newComp("S05 thumbs up", DUR);
main.motionBlur = true;
main.shutterAngle = 180;

var a = main.layers.add(friend);
a.name = "Friend";
span(a, 0, CUT);
var b = main.layers.add(train);
b.name = "Train";
b.startTime = CUT;
span(b, CUT, DUR);

var burst = speedLines(main, "Sunburst", [760, 400], UP, CUT, { color: "white", density: 2.2, clear: 520, thin: 135, posterize: 8 });
fx(burst, "Tint", { "Map Black To": [0, 0, 0, 1], "Map White To": [1, 0.78, 0.45, 1] });
keys(burst.transform.property("Opacity"), [[UP, 0], [UP + fr(3), 42], [fr(58), 34], [CUT - fr(2), 0]]);
keys(burst.transform.property("Rotation"), [[UP, 0], [CUT, 14]]);
var warm = roomLight(main, "Warm flash", [1080, 600], 1300, [1, 0.6, 0.3], [[UP, 0], [UP + fr(2), 55], [fr(56), 18], [CUT, 0]]);

glint(main, "Thumb glint L", thumbL, fr(42), 0.45, { size: 260, tint: [1, 0.9, 0.6] });
glint(main, "Thumb glint R", thumbR, fr(44), 0.45, { size: 230, tint: [1, 0.9, 0.6] });
sfxText(main, "グッ!!", [470, 250], fr(42), { size: 190, rotation: -9, hold: 0.55 });
sfxText(main, "MANTAP!", [520, 420], fr(46), { size: 92, rotation: -9, font: "Impact", tracking: 30, fill: [1, 1, 1], stroke: [0.85, 0.3, 0.05], outer: [0.1, 0.03, 0.02], hold: 0.45, slam: 160 });

// whip into the train
var streaks = motionStreaks(main, "Train streaks", CUT - fr(4), CUT + 0.7, { density: 3, thin: 160, speed: -14000 });
keys(streaks.transform.property("Opacity"), [[CUT - fr(4), 0], [CUT, 80], [CUT + 0.7, 0, "in"]]);
var whipBlur = adjustment(main, "Whip blur", CUT - fr(4), CUT + fr(6));
fx(whipBlur, "Directional Blur", { "Direction": 90, "Blur Length": [[CUT - fr(4), 0], [CUT, 160], [CUT + fr(6), 0, "in"]] });

cameraRig(main, [[fr(42), 9, 6], [CUT, 14, 5]], null,
  [[0, 100], [UP, 100], [fr(42), 106, "out"], [fr(56), 104], [CUT - fr(1), 104], [CUT, 112, "out"], [CUT + 0.5, 100, "both"]]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s05_friend_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
