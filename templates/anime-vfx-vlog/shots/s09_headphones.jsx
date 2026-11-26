// S09 · Headphones. Source 7:57.5–8:02.1. While he listens at the record store, coloured music
// notes pop out of his headphones and drift up on the beat, with a warm colour pop.
// @comp S09 headphones

var DUR = 4.6;
var head = [[0, [1000, 340]], [1.33, [1035, 330]], [2.67, [1110, 300]], [4.0, [1080, 210]], [DUR, [1070, 200]]];
function headAt(t) {
  for (var i = 0; i < head.length - 1; i++) {
    if (t <= head[i + 1][0]) {
      var u = (t - head[i][0]) / (head[i + 1][0] - head[i][0]);
      return [head[i][1][0] + (head[i + 1][1][0] - head[i][1][0]) * u, head[i][1][1] + (head[i + 1][1][1] - head[i][1][1]) * u];
    }
  }
  return head[head.length - 1][1];
}
var plateItem = footage(ROOT + "/media/headphones.mov");
var main = newComp("S09 headphones", DUR);
main.motionBlur = true;
main.shutterAngle = 180;
var plate = main.layers.add(plateItem);
plate.name = "Plate";
fx(plate, "Hue/Saturation", { "Master Saturation": [[0.8, 0], [1.1, 22]] });
var glow = roomLight(main, "Music glow", [1060, 300], 700, [1, 0.5, 0.75], [[0.8, 0], [1.1, 28], [DUR, 24]]);
keys(glow.Effects.property("Gradient Ramp").property("Start of Ramp"), head);

var notes = ["♪", "♫", "♪", "♬", "♪", "♫", "♪", "♫", "♬"];
var colors = [[1, 0.45, 0.7], [1, 0.85, 0.25], [0.4, 0.85, 1], [1, 0.45, 0.7], [0.6, 1, 0.6], [1, 0.85, 0.25], [0.4, 0.85, 1], [1, 0.45, 0.7], [1, 0.85, 0.25]];
for (var i = 0; i < notes.length; i++) {
  var t = 0.9 + i * 0.4;
  if (t > DUR - 0.5) break;
  var side = (i % 2) ? 1 : -1;
  var h = headAt(t);
  var start = [h[0] + side * 120, h[1] - 10];
  var n = main.layers.addText(notes[i]);
  n.name = "Note " + (i + 1);
  span(n, t, Math.min(DUR, t + 1.4));
  var d = n.property("Source Text").value;
  d.font = "SegoeUISymbol"; d.fontSize = 90 + (i % 3) * 18; d.applyFill = true; d.fillColor = colors[i];
  d.applyStroke = true; d.strokeColor = [0.08, 0.05, 0.12]; d.strokeWidth = 7; d.strokeOverFill = false;
  n.property("Source Text").setValue(d);
  keys(n.transform.property("Position"), [[t, start, "out"], [t + 1.4, [start[0] + side * 160, start[1] - 300]]]);
  keys(n.transform.property("Scale"), [[t, [0, 0], "out"], [t + fr(4), [120, 120], "both"], [t + fr(7), [100, 100]]]);
  keys(n.transform.property("Opacity"), [[t + 1.0, 100], [t + 1.4, 0]]);
  n.transform.property("Rotation").expression = "Math.sin((time - " + t + ") * 8) * 14";
}
sfxText(main, "ノリノリ♪", [520, 280], 1.2, { size: 120, rotation: -8, fill: [1, 0.9, 0.95], stroke: [0.85, 0.25, 0.55], hold: 2.6, slam: 170 });

cameraRig(main, [], null, [[0, 100], [0.8, 100], [DUR, 106, "in"]], [1060, 300]);

var sfxLayer = main.layers.add(footage(ROOT + "/sfx/s09_headphones_sfx.wav"));
sfxLayer.name = "SFX";
sfxLayer.moveToEnd();
