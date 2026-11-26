// S11f · The box stays. Source 15:45.0–15:53.6. The claw lifts the box and leaves it hanging
// on its prongs; from 4.0 s a manga speech bubble pops from the box: "Aku nyaman di sini."
// @comp S11f final

var DUR = 8.6, POP = 4.0;
var boxKeys = [[3.67, [778, 476]], [4.0, [804, 476]], [5.0, [900, 470]], [6.0, [822, 440]], [7.0, [880, 440]], [8.0, [925, 432]], [8.6, [951, 432]]];
var plateItem = footage(ROOT + "/media/arcade_final.mov");
var main = newComp("S11f final", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var plate = main.layers.add(plateItem);
plate.name = "Plate";

var bubbleComp = newComp("S11f bubble", DUR, 1000, 420);
var body = bubbleComp.layers.addShape();
body.name = "Bubble";
var bg = body.property("Contents").addProperty("ADBE Vector Group");
setv(bg.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [760, 280] });
setv(bg.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": [1, 1, 1, 1] });
setv(bg.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": [0.05, 0.05, 0.07, 1], "Stroke Width": 8 });
setv(body.transform, { "Position": [600, 200] });
var tail = bubbleComp.layers.addShape();
tail.name = "Tail";
var tg = tail.property("Contents").addProperty("ADBE Vector Group");
var tp = tg.property("Contents").addProperty("ADBE Vector Shape - Group");
var ts = new Shape();
ts.vertices = [[-238, -42], [-220, 40], [-460, 120]];
ts.closed = true;
tp.property("Path").setValue(ts);
setv(tg.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": [1, 1, 1, 1] });
setv(tg.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": [0.05, 0.05, 0.07, 1], "Stroke Width": 8 });
var cover = bubbleComp.layers.addShape();
cover.name = "Tail join";
var cg = cover.property("Contents").addProperty("ADBE Vector Group");
setv(cg.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [70, 110] });
setv(cg.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": [1, 1, 1, 1] });
setv(cover.transform, { "Position": [290, 212] });
var words = bubbleComp.layers.addText("Aku nyaman di sini.");
words.name = "Line";
var d = words.property("Source Text").value;
d.font = "SegoeUI-Bold"; d.fontSize = 64; d.applyFill = true; d.fillColor = [0.05, 0.05, 0.07]; d.applyStroke = false;
d.justification = ParagraphJustification.CENTER_JUSTIFY;
words.property("Source Text").setValue(d);
var r = words.sourceRectAtTime(0, false);
setv(words.transform, { "Anchor Point": [r.left + r.width / 2, r.top + r.height / 2], "Position": [600, 200] });

var bubble = main.layers.add(bubbleComp);
bubble.name = "Speech bubble";
span(bubble, POP, DUR);
setv(bubble.transform, { "Anchor Point": [40, 330] });
var tip = [];
for (var i = 0; i < boxKeys.length; i++) tip.push([boxKeys[i][0], [boxKeys[i][1][0] + 170, boxKeys[i][1][1] - 40]]);
keys(bubble.transform.property("Position"), tip);
keys(bubble.transform.property("Scale"), [[POP, [0, 0], "out"], [POP + fr(5), [94, 94], "both"], [POP + fr(8), [82, 82], "both"], [POP + fr(11), [85, 85]]]);
bubble.transform.property("Rotation").expression = "Math.sin(time * 3) * 1.5";
sfxText(main, "♪", [1500, 680], POP + 0.4, { size: 130, rotation: 12, font: "Segoe UI Symbol", fill: [1, 0.6, 0.85], stroke: [0.4, 0.1, 0.3], hold: 3.6, slam: 140 });

cameraRig(main, [[POP, 5, 7]], null, [[0, 100], [POP, 100], [POP + fr(3), 104, "out"], [DUR, 108]]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s11f_final_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
