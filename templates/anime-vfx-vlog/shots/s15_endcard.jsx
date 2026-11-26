// S15 · End card, 4 s. Ink-black field with falling snow, "つづく" (to be continued) slams in,
// "Bersambung ke Hari 3" wipes on and an arrow draws itself toward the next episode.
// @comp S15 end card

var DUR = 4.0;
var main = newComp("S15 end card", DUR);
var bg = solid(main, "Ink", [0.05, 0.06, 0.12]);
fx(bg, "Gradient Ramp", { "Start of Ramp": [960, 300], "Start Color": [0.11, 0.15, 0.32, 1], "End of Ramp": [960, 1200], "End Color": [0.03, 0.03, 0.07, 1], "Ramp Shape": 2 });
var snow = adjustment(main, "Snow");
fx(snow, "Snowfall", { "Flakes": 2600, "Size": 2.4, "Speed": 50, "Wind": 14, "Opacity": 80, "Composite With Original": 1 });

sfxText(main, "つづく", [960, 420], 0.35, { size: 260, rotation: -3, fill: [1, 1, 1], stroke: [0.89, 0.23, 0.18], outer: [0.03, 0.03, 0.07], hold: DUR - 0.4, slam: 210, tracking: 120 });
var line = main.layers.addText("Bersambung ke Hari 3");
line.name = "Next episode";
span(line, 0.75, DUR);
var d = line.property("Source Text").value;
d.font = "AlegreyaSans-Black"; d.fontSize = 96; d.applyFill = true; d.fillColor = [0.81, 0.88, 0.96]; d.applyStroke = false;
d.justification = ParagraphJustification.CENTER_JUSTIFY;
line.property("Source Text").setValue(d);
var r = line.sourceRectAtTime(1.0, false);
setv(line.transform, { "Anchor Point": [r.left + r.width / 2, r.top + r.height / 2], "Position": [900, 690] });
fx(line, "Linear Wipe", { "Transition Completion": [[0.75, 100], [1.25, 0, "in"]], "Wipe Angle": 270, "Feather": 80 });

var arrow = main.layers.addShape();
arrow.name = "Arrow";
span(arrow, 1.1, DUR);
var g = arrow.property("Contents").addProperty("ADBE Vector Group");
var p = g.property("Contents").addProperty("ADBE Vector Shape - Group");
var s = new Shape();
s.vertices = [[0, 0], [150, 0], [120, -30], [150, 0], [120, 30]];
s.closed = false;
p.property("Path").setValue(s);
setv(g.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": [0.89, 0.23, 0.18, 1], "Stroke Width": 14, "Line Cap": 2, "Line Join": 2 });
var tr = arrow.property("Contents").addProperty("ADBE Vector Filter - Trim");
keys(tr.property("End"), [[1.1, 0, "out"], [1.5, 100]]);
setv(arrow.transform, { "Position": [900 + r.width / 2 + 40, 700] });
arrow.transform.property("Position").expression = "value + [Math.max(0, Math.sin(time * 5)) * 12, 0]";

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s15_endcard_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
