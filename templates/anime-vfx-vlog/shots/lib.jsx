// Shared anime VFX builders for EffectCraft (After Effects-style JSX).
// build-shot.mjs prepends ROOT, FPS and TRACK, then this file, then the shot script.

var W = 1920, H = 1080;
function fr(n) { return n / FPS; }

// ---------- properties ----------
function prop(group, path) {
  var parts = path.split("/");
  var p = group;
  for (var i = 0; i < parts.length; i++) {
    p = p.property(parts[i]);
    if (!p) throw new Error("No property '" + path + "' at '" + parts[i] + "'");
  }
  return p;
}

// values: {"Path/To/Prop": value | [[t, v], ...] keyframes | "=expression"}
function setv(group, values) {
  for (var k in values) {
    if (!values.hasOwnProperty(k)) continue;
    var p = prop(group, k), v = values[k];
    if (v instanceof Array && v.length && v[0] instanceof Array) { keys(p, v); continue; }
    if (typeof v === "string" && v.charAt(0) === "=") p.expression = v.substring(1);
    else p.setValue(v);
  }
}

// keys: [[t, value, ease?]] ease: "in" | "out" | "both" | "hold" (default linear)
function keys(p, list) {
  for (var i = 0; i < list.length; i++) p.setValueAtTime(list[i][0], list[i][1]);
  for (var j = 0; j < list.length; j++) {
    var e = list[j][2];
    if (!e) continue;
    var idx = p.nearestKeyIndex(list[j][0]);
    try {
      if (e === "hold") { p.setInterpolationTypeAtKey(idx, KeyframeInterpolationType.HOLD); continue; }
      p.setInterpolationTypeAtKey(idx, KeyframeInterpolationType.BEZIER);
      var dims = (p.value instanceof Array && p.propertyValueType !== PropertyValueType.TwoD_SPATIAL && p.propertyValueType !== PropertyValueType.ThreeD_SPATIAL) ? p.value.length : 1;
      var easeIn = [], easeOut = [];
      for (var d = 0; d < dims; d++) {
        easeIn.push(new KeyframeEase(0, (e === "in" || e === "both") ? 85 : 0.1));
        easeOut.push(new KeyframeEase(0, (e === "out" || e === "both") ? 85 : 0.1));
      }
      p.setTemporalEaseAtKey(idx, easeIn, easeOut);
    } catch (err) {}
  }
}

function fx(layer, name, values) {
  var e = layer.Effects.addProperty(name);
  if (!e) throw new Error("Effect not found: " + name);
  if (values) setv(e, values);
  return e;
}

// ---------- items and layers ----------
var _items = {};
function footage(path) {
  if (_items[path]) return _items[path];
  var item = app.project.importFile(new ImportOptions(new File(path)));
  _items[path] = item;
  return item;
}

function newComp(name, dur, w, h) {
  return app.project.items.addComp(name, w || W, h || H, 1, dur, FPS);
}

function solid(comp, name, color, w, h) {
  return comp.layers.addSolid(color || [0, 0, 0], name, w || comp.width, h || comp.height, 1);
}

function adjustment(comp, name, inT, outT) {
  var l = solid(comp, name, [1, 1, 1]);
  l.adjustmentLayer = true;
  if (inT !== undefined) l.inPoint = inT;
  if (outT !== undefined) l.outPoint = outT;
  return l;
}

function span(layer, inT, outT) {
  if (outT !== undefined) layer.outPoint = outT;
  if (inT !== undefined) layer.inPoint = inT;
  return layer;
}

// Track data (from track.py) as keyframes every `step` frames, with an offset in px.
function trackKeys(p, xKey, yKey, dx, dy, from, to, step) {
  step = step || 2;
  var list = [];
  for (var f = from; f <= to; f += step) {
    var i = Math.min(f, TRACK.frames - 1);
    list.push([fr(f), [TRACK[xKey][i] + (dx || 0), TRACK[yKey][i] + (dy || 0)]]);
  }
  keys(p, list);
}

function trackAt(key, f) { return TRACK[key][Math.max(0, Math.min(f, TRACK.frames - 1))]; }

// ---------- subject ----------
// Plate cut out by a luma matte video.
function subjectComp(name, plate, matte, dur) {
  var c = newComp(name, dur);
  var p = c.layers.add(plate);
  p.audioEnabled = false;
  var m = c.layers.add(matte);
  m.audioEnabled = false;
  p.setTrackMatte(m, TrackMatteType.LUMA);
  return c;
}

// Grown, softened silhouette from the matte, with extra reach above the head (flames rise).
function silhouetteComp(name, matte, dur, grow, lift) {
  var c = newComp(name, dur);
  var up = c.layers.add(matte);
  up.audioEnabled = false;
  fx(up, "Minimax", { "Operation": 2, "Radius": Math.round(grow * 0.7), "Channel": 1 });
  setv(up.transform, { "Position": [W / 2, H / 2 - lift], "Opacity": 85 });
  var base = c.layers.add(matte);
  base.audioEnabled = false;
  fx(base, "Minimax", { "Operation": 2, "Radius": grow, "Channel": 1 });
  base.blendingMode = BlendingMode.LIGHTEN;
  var soft = adjustment(c, "Soften");
  fx(soft, "Fast Box Blur", { "Blur Radius": Math.round(grow * 0.8), "Iterations": 3 });
  return c;
}

// Cel-shaded flame aura: rising fractal flames inside the grown silhouette, banded into hard
// anime colour steps. Composite with ADD. o: {grow, lift, palette, speed, size, seed, reach}
var PALETTE_GOLD = "0:0,0,0 0.28:0.92,0.24,0.02 0.5:1,0.58,0.05 0.72:1,0.88,0.3 0.87:1,1,0.86";
var PALETTE_BLUE = "0:0,0,0 0.28:0.08,0.2,0.92 0.5:0.22,0.52,1 0.72:0.58,0.84,1 0.87:0.94,1,1";
function auraComp(name, matte, dur, o) {
  var sil = silhouetteComp(name + " silhouette", matte, dur, o.grow, o.lift);
  var c = newComp(name, dur);
  solid(c, "Black", [0, 0, 0]);
  var core = c.layers.add(sil);
  setv(core.transform, { "Opacity": 62 });
  var matteLayer = c.layers.add(sil);
  var n = solid(c, "Flame noise", [0, 0, 0]);
  var sp = o.speed || 1;
  fx(n, "Fractal Noise", {
    "Fractal Type": 4, "Noise Type": 3, "Contrast": 170, "Brightness": 4,
    "Transform/Uniform Scaling": 0, "Transform/Scale Width": o.size || 55, "Transform/Scale Height": (o.size || 55) * 2.8,
    "Transform/Offset Turbulence": "=[960, 540 + time * " + (-950 * sp) + "]",
    "Complexity": 4, "Evolution": "=time * " + (520 * sp), "Evolution Options/Random Seed": o.seed || 3
  });
  n.setTrackMatte(matteLayer, TrackMatteType.LUMA);
  var lick = adjustment(c, "Flame lick");
  fx(lick, "Turbulent Displace", {
    "Displacement": 1, "Amount": o.reach || 120, "Size": 52, "Complexity": 2, "Pinning": 1,
    "Offset (Turbulence)": "=[960, 540 + time * " + (-1400 * sp) + "]", "Evolution": "=time * " + (640 * sp)
  });
  fx(lick, "Fast Box Blur", { "Blur Radius": 4, "Iterations": 2 });
  fx(lick, "Levels", { "Input Black": o.gaps || 0.06, "Input White": 0.82, "Output White": 0.94 });
  fx(lick, "Colorama", {
    "Output Cycle/Use Preset Palette": 9, "Output Cycle/Output Cycle": o.palette || PALETTE_GOLD,
    "Output Cycle/Interpolate Palette": 0
  });
  fx(lick, "Glow", { "Glow Based On": 2, "Glow Threshold": 55, "Glow Radius": 34, "Glow Intensity": 0.8 });
  return c;
}

// ---------- anime staples ----------
// Manga focus lines around `center`. o: {color:"black"|"white", density, clear (px radius kept clear), posterize}
function speedLines(comp, name, center, inT, outT, o) {
  o = o || {};
  var size = 4400;
  var l = solid(comp, name, [0, 0, 0], size, size);
  span(l, inT, outT);
  fx(l, "Fractal Noise", {
    "Fractal Type": 1, "Noise Type": 1, "Contrast": 520, "Brightness": -(o.thin || 150),
    "Transform/Uniform Scaling": 0, "Transform/Scale Width": o.density || 6, "Transform/Scale Height": 9000,
    "Complexity": 1, "Evolution": "=posterizeTime(" + (o.posterize || 15) + "); time * 4000"
  });
  fx(l, "Polar Coordinates", { "Interpolation": 100, "Type of Conversion": 2 });
  if (o.color === "black") {
    fx(l, "Invert", {});
    l.blendingMode = BlendingMode.MULTIPLY;
  } else {
    l.blendingMode = BlendingMode.SCREEN;
  }
  setv(l.transform, { "Position": center });
  var m = l.Masks.addProperty("Mask");
  var r = o.clear || 380, cx = size / 2, cy = size / 2, k = 0.5523 * r;
  var s = new Shape();
  s.vertices = [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]];
  s.inTangents = [[-k, 0], [0, -k], [k, 0], [0, k]];
  s.outTangents = [[k, 0], [0, k], [-k, 0], [0, -k]];
  s.closed = true;
  m.property("Mask Path").setValue(s);
  m.maskMode = MaskMode.SUBTRACT;
  m.property("Mask Feather").setValue([o.feather || 260, o.feather || 260]);
  return l;
}

// Expanding energy ring. o: {color, width, size, dur}
function shockwave(comp, name, t, center, o) {
  o = o || {};
  var d = o.dur || 0.45;
  var l = comp.layers.addShape();
  l.name = name;
  span(l, t, t + d + fr(2));
  var g = l.property("Contents").addProperty("ADBE Vector Group");
  var e = g.property("Contents").addProperty("ADBE Vector Shape - Ellipse");
  setv(e, { "Size": [o.size || 2600, (o.size || 2600) * (o.squash || 0.62)] });
  var st = g.property("Contents").addProperty("ADBE Vector Graphic - Stroke");
  setv(st, { "Color": (o.color || [1, 0.92, 0.6]).concat([1]) });
  keys(st.property("Stroke Width"), [[t, o.width || 90, "out"], [t + d, 2]]);
  setv(l.transform, { "Position": center });
  keys(l.transform.property("Scale"), [[t, [2, 2], "out"], [t + d, [100, 100]]]);
  keys(l.transform.property("Opacity"), [[t, 100], [t + d * 0.55, 85], [t + d, 0]]);
  fx(l, "Turbulent Displace", { "Amount": 22, "Size": 60, "Evolution": "=time*400" });
  fx(l, "Glow", { "Glow Threshold": 30, "Glow Radius": 40, "Glow Intensity": 1.4, "Composite Original": 2 });
  l.blendingMode = BlendingMode.ADD;
  return l;
}

// Flickering lightning between two tracked points. o: {color, core, from:[key x, key y, dx, dy], to:[...], f0, f1, seed, rate}
function lightning(comp, name, inT, outT, o) {
  var l = solid(comp, name, [0, 0, 0]);
  span(l, inT, outT);
  var e = fx(l, "Advanced Lightning", {
    "Lightning Type": o.type || 2, "Conductivity State": "=posterizeTime(" + (o.rate || 12) + "); time * 37 + " + (o.seed || 1) * 11,
    "Core Settings/Core Radius": o.core || 2.6, "Core Settings/Core Opacity": 100, "Core Settings/Core Color": [1, 1, 1, 1],
    "Glow Settings/Glow Radius": o.glow || 38, "Glow Settings/Glow Opacity": 80, "Glow Settings/Glow Color": (o.color || [0.35, 0.65, 1]).concat([1]),
    "Turbulence": o.turbulence || 1.4, "Forking": o.forking || 30, "Decay": 0.25, "Composite On Original": 0
  });
  if (o.fromKeys) {
    var shift = function (list, d) { var r = []; for (var i = 0; i < list.length; i++) r.push([list[i][0], [list[i][1][0] + (d ? d[0] : 0), list[i][1][1] + (d ? d[1] : 0)]]); return r; };
    keys(prop(e, "Origin"), shift(o.fromKeys, o.fromOffset));
    keys(prop(e, "Direction"), shift(o.toKeys, o.toOffset));
  } else {
    trackKeys(prop(e, "Origin"), o.from[0], o.from[1], o.from[2], o.from[3], o.f0, o.f1, 2);
    trackKeys(prop(e, "Direction"), o.to[0], o.to[1], o.to[2], o.to[3], o.f0, o.f1, 2);
  }
  setv(l.transform, { "Opacity": "=posterizeTime(" + (o.rate || 12) + "); seedRandom(" + (o.seed || 1) + ", false); random() < " + (o.duty || 0.6) + " ? 100 : 0" });
  l.blendingMode = BlendingMode.ADD;
  return l;
}

// Particle burst or stream. o: Particle Emitter 2D values
function particles(comp, name, inT, outT, o) {
  var l = solid(comp, name, [0, 0, 0]);
  span(l, inT, outT);
  fx(l, "Particle Emitter 2D", o);
  l.blendingMode = BlendingMode.ADD;
  return l;
}

// Decaying camera shake and zoom punches on everything below. hits: [[t, amplitude px, decay/s]], rumble: [[t, amp]]
function cameraRig(comp, hits, rumble, punches, anchor) {
  var l = adjustment(comp, "Camera rig");
  var hitList = [], i;
  for (i = 0; i < hits.length; i++) hitList.push("[" + hits[i].join(",") + "]");
  var rumbleExpr = rumble ? "var rk = " + JSON.stringify(rumble) + "; var ra = 0; for (var j = 0; j < rk.length - 1; j++) { if (time >= rk[j][0] && time < rk[j + 1][0]) { var u = (time - rk[j][0]) / (rk[j + 1][0] - rk[j][0]); ra = rk[j][1] + (rk[j + 1][1] - rk[j][1]) * u; } }" : "var ra = 0;";
  var e = fx(l, "Transform", {
    "Position": "=var hits = [" + hitList.join(",") + "]; var dx = 0, dy = 0; for (var i = 0; i < hits.length; i++) { var d = time - hits[i][0]; if (d >= 0) { var a = hits[i][1] * Math.exp(-d * hits[i][2]); dx += Math.sin(d * 71 + i) * a; dy += Math.cos(d * 57 + i * 2) * a * 0.75; } } " + rumbleExpr + " seedRandom(7, false); var n = noise([time * 22, 3]) * ra, m = noise([time * 19, 9]) * ra; value + [dx + n, dy + m]",
    "Rotation": "=var hits = [" + hitList.join(",") + "]; var r = 0; for (var i = 0; i < hits.length; i++) { var d = time - hits[i][0]; if (d >= 0) r += Math.sin(d * 33 + i) * hits[i][1] * 0.018 * Math.exp(-d * hits[i][2]); } r",
    "Use Composition's Shutter Angle": 0, "Shutter Angle": 180
  });
  if (anchor) setv(e, { "Anchor Point": anchor, "Position": "=var anc = " + JSON.stringify(anchor) + "; " + e.property("Position").expression.replace("value +", "anc +") });
  if (punches) keys(prop(e, "Scale Height"), punches);
  return l;
}

// Four-point anime glint (crossed light streaks) following keyframed points. pts: [[t, [x, y]], ...]
function glint(comp, name, pts, t0, dur, o) {
  o = o || {};
  var l = comp.layers.addShape();
  l.name = name;
  span(l, t0, t0 + dur);
  var size = o.size || 260;
  var spokes = [[size, size * 0.055, 0], [size * 0.055, size, 0], [size * 0.42, size * 0.035, 45], [size * 0.42, size * 0.035, -45]];
  for (var i = 0; i < spokes.length; i++) {
    var g = l.property("Contents").addProperty("ADBE Vector Group");
    setv(g.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [spokes[i][0], spokes[i][1]] });
    setv(g.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": (o.color || [1, 1, 1]).concat([1]) });
    setv(g.property("Transform"), { "Rotation": spokes[i][2] });
  }
  var core = l.property("Contents").addProperty("ADBE Vector Group");
  setv(core.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [size * 0.14, size * 0.14] });
  setv(core.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": [1, 1, 1, 1] });
  keys(l.transform.property("Position"), pts);
  keys(l.transform.property("Scale"), [[t0, [0, 0], "out"], [t0 + dur * 0.28, [115, 115], "both"], [t0 + dur * 0.6, [85, 85]], [t0 + dur, [0, 0], "in"]]);
  keys(l.transform.property("Rotation"), [[t0, -20], [t0 + dur, 70]]);
  fx(l, "Glow", { "Glow Threshold": 20, "Glow Radius": o.glow || 40, "Glow Intensity": 1.6, "Glow Colors": 2, "Color A": (o.tint || [1, 0.8, 0.95]).concat([1]), "Color B": (o.tint || [1, 0.8, 0.95]).concat([1]), "Composite Original": 2 });
  l.blendingMode = BlendingMode.ADD;
  return l;
}

// Kanji / katakana sound-effect lettering with a slam-in, jitter and exit.
// o: {size, fill, stroke, outer, rotation, hold}
function sfxText(comp, text, pos, t, o) {
  o = o || {};
  var hold = o.hold || 1.0;
  var layers = [];
  var passes = [
    { name: text + " outer", fill: o.outer || [0.06, 0.02, 0.02], stroke: o.outer || [0.06, 0.02, 0.02], width: (o.size || 210) * 0.2 },
    { name: text, fill: o.fill || [1, 0.94, 0.55], stroke: o.stroke || [0.75, 0.08, 0.05], width: (o.size || 210) * 0.07 }
  ];
  for (var i = 0; i < passes.length; i++) {
    var l = comp.layers.addText(text);
    l.name = passes[i].name;
    var sp = l.property("Source Text"), d = sp.value;
    d.font = o.font || "YuGothic-Bold"; d.fontSize = o.size || 210; d.applyFill = true; d.fillColor = passes[i].fill;
    d.applyStroke = true; d.strokeColor = passes[i].stroke; d.strokeWidth = passes[i].width; d.strokeOverFill = false;
    d.fauxItalic = true; d.tracking = o.tracking || -60; d.justification = ParagraphJustification.CENTER_JUSTIFY;
    sp.setValue(d);
    span(l, t, t + hold + 0.25);
    var r = l.sourceRectAtTime(t, false);
    setv(l.transform, { "Anchor Point": [r.left + r.width / 2, r.top + r.height / 2], "Position": pos, "Rotation": o.rotation || -9 });
    keys(l.transform.property("Scale"), [[t, [o.slam || 235, o.slam || 235], "out"], [t + fr(3), [92, 92], "both"], [t + fr(6), [100, 100]], [t + hold, [106, 106], "in"], [t + hold + fr(5), [150, 150]]]);
    keys(l.transform.property("Opacity"), [[t, 0], [t + fr(1), 100], [t + hold, 100], [t + hold + fr(5), 0]]);
    l.transform.property("Position").expression = "posterizeTime(12); seedRandom(4, false); value + (time < " + (t + 0.6) + " ? random([-7,-7],[7,7]) : random([-2,-2],[2,2]))";
    layers.push(l);
  }
  return layers;
}

// Soft coloured light thrown on the room by the effect. ADD a radial ramp.
function roomLight(comp, name, center, radius, color, opacityKeys) {
  var l = solid(comp, name, [0, 0, 0]);
  fx(l, "Gradient Ramp", {
    "Start of Ramp": center, "Start Color": color.concat([1]), "End of Ramp": [center[0] + radius, center[1]],
    "End Color": [0, 0, 0, 1], "Ramp Shape": 2
  });
  l.blendingMode = BlendingMode.ADD;
  keys(l.transform.property("Opacity"), opacityKeys);
  return l;
}

// One white frame, then manga negative impact frames (alternating ink / inverted ink).
function impactFrames(comp, t, count) {
  var flash = solid(comp, "Impact flash", [1, 1, 1]);
  span(flash, t, t + fr(1));
  var ink = adjustment(comp, "Impact ink", t + fr(1), t + fr(1 + count));
  fx(ink, "Black & White", {});
  fx(ink, "Levels", { "Input Black": 0.3, "Input White": 0.62, "Gamma": 0.8 });
  fx(ink, "Invert", { "Blend With Original": "=Math.round((time - " + (t + fr(1)) + ") * " + FPS + ") % 2 == 0 ? 0 : 100" });
  return [flash, ink];
}

// Final look: contrast, vignette, grain. The master grade is applied once in FilmCraft, so shots
// skip this unless USE_FINISH is set.
function finish(comp, o) {
  if (typeof USE_FINISH === "undefined" || !USE_FINISH) return null;
  o = o || {};
  var l = adjustment(comp, "Finish");
  fx(l, "Levels", { "Input Black": o.black || 0.025, "Input White": o.white || 0.97, "Gamma": o.gamma || 0.95 });
  fx(l, "Vignette", { "Amount": o.vignette || 38, "Angle of View": 70 });
  fx(l, "Add Grain", { "Viewing Mode": 3, "Preset": 1, "Tweaking/Intensity": o.grain || 0.45, "Tweaking/Size": 1.15, "Color/Monochromatic": 1 });
  return l;
}

// Spinning energy ball precomp (square). Composite with ADD. o: {size, core:[r,g,b], edge:[r,g,b]}
function energyBallComp(name, dur, o) {
  o = o || {};
  var size = o.size || 640;
  var c = newComp(name, dur, size, size);
  var swirl = solid(c, "Swirl", [0, 0, 0]);
  fx(swirl, "Fractal Noise", { "Fractal Type": 6, "Noise Type": 3, "Contrast": 160, "Brightness": 5,
    "Transform/Scale": 38, "Complexity": 4, "Evolution": "=time * 900" });
  fx(swirl, "Twirl", { "Angle": "=time * -1400 - 420", "Twirl Radius": 55 });
  fx(swirl, "Tint", { "Map Black To": (o.edge || [0.04, 0.1, 0.65]).concat([1]), "Map White To": (o.core || [0.85, 0.96, 1]).concat([1]) });
  var m = swirl.Masks.addProperty("Mask");
  var r = size * 0.3, cx = size / 2, k = 0.5523 * r, sh = new Shape();
  sh.vertices = [[cx, cx - r], [cx + r, cx], [cx, cx + r], [cx - r, cx]];
  sh.inTangents = [[-k, 0], [0, -k], [k, 0], [0, k]];
  sh.outTangents = [[k, 0], [0, k], [-k, 0], [0, -k]];
  sh.closed = true;
  m.property("Mask Path").setValue(sh);
  m.property("Mask Feather").setValue([size * 0.08, size * 0.08]);
  var core = c.layers.addShape();
  core.name = "Core";
  var g = core.property("Contents").addProperty("ADBE Vector Group");
  setv(g.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [size * 0.22, size * 0.22] });
  setv(g.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": [1, 1, 1, 1] });
  setv(core.transform, { "Position": [cx, cx], "Scale": "=var s = 100 + 12 * Math.sin(time * 40); [s, s]" });
  fx(core, "Fast Box Blur", { "Blur Radius": size * 0.04 });
  core.blendingMode = BlendingMode.ADD;
  var ring = c.layers.addShape();
  ring.name = "Ring";
  var rg = ring.property("Contents").addProperty("ADBE Vector Group");
  setv(rg.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [size * 0.66, size * 0.62] });
  setv(rg.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": (o.ringColor || [0.55, 0.85, 1]).concat([1]), "Stroke Width": size * 0.012 });
  setv(ring.transform, { "Position": [cx, cx], "Rotation": "=time * 720" });
  fx(ring, "Turbulent Displace", { "Amount": 30, "Size": 25, "Evolution": "=time * 1200" });
  ring.blendingMode = BlendingMode.ADD;
  var glow = adjustment(c, "Glow");
  fx(glow, "Glow", { "Glow Threshold": 35, "Glow Radius": size * 0.07, "Glow Intensity": 1.5, "Glow Colors": 2,
    "Color A": [0.8, 0.95, 1, 1], "Color B": (o.glowColor || [0.2, 0.5, 1]).concat([1]) });
  return c;
}

// Anime technique-name banner: a skewed ink band with the move's name and a subtitle line.
function techniqueBanner(comp, jp, sub, t, dur, o) {
  o = o || {};
  var y = o.y || 860;
  var band = comp.layers.addShape();
  band.name = "Banner band";
  span(band, t, t + dur);
  var g = band.property("Contents").addProperty("ADBE Vector Group");
  setv(g.property("Contents").addProperty("ADBE Vector Shape - Rect"), { "Size": [1500, 210] });
  setv(g.property("Contents").addProperty("ADBE Vector Graphic - Fill"), { "Color": (o.band || [0.04, 0.03, 0.06]).concat([1]) });
  setv(g.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": (o.edge || [0.35, 0.8, 1]).concat([1]), "Stroke Width": 6 });
  setv(band.transform, { "Rotation": -4, "Opacity": 92 });
  keys(band.transform.property("Position"), [[t, [2900, y], "out"], [t + fr(5), [1180, y], "both"], [t + dur - fr(5), [1120, y], "in"], [t + dur, [-700, y]]]);
  var title = comp.layers.addText(jp);
  title.name = "Banner title";
  span(title, t + fr(2), t + dur);
  var d = title.property("Source Text").value;
  d.font = "YuGothic-Bold"; d.fontSize = o.size || 120; d.applyFill = true; d.fillColor = [1, 1, 1];
  d.applyStroke = true; d.strokeColor = o.edge || [0.35, 0.8, 1]; d.strokeWidth = 6; d.strokeOverFill = false; d.fauxItalic = true; d.tracking = 40;
  d.justification = ParagraphJustification.CENTER_JUSTIFY;
  title.property("Source Text").setValue(d);
  setv(title.transform, { "Rotation": -4 });
  keys(title.transform.property("Position"), [[t + fr(2), [2700, y - 10], "out"], [t + fr(7), [1130, y - 10], "both"], [t + dur - fr(5), [1060, y - 10], "in"], [t + dur, [-760, y - 10]]]);
  var line = comp.layers.addText(sub);
  line.name = "Banner subtitle";
  span(line, t + fr(4), t + dur);
  var d2 = line.property("Source Text").value;
  d2.font = "Impact"; d2.fontSize = o.subSize || 54; d2.applyFill = true; d2.fillColor = o.edge || [0.35, 0.8, 1];
  d2.applyStroke = false; d2.tracking = 140; d2.justification = ParagraphJustification.CENTER_JUSTIFY;
  line.property("Source Text").setValue(d2);
  setv(line.transform, { "Rotation": -4 });
  keys(line.transform.property("Position"), [[t + fr(4), [2700, y + 95], "out"], [t + fr(9), [1160, y + 85], "both"], [t + dur - fr(5), [1100, y + 85], "in"], [t + dur, [-700, y + 85]]]);
  return [band, title, line];
}

// Parallel manga motion streaks (horizontal by default). o: {angle, density, thin, speed}
function motionStreaks(comp, name, inT, outT, o) {
  o = o || {};
  var l = solid(comp, name, [0, 0, 0], 3000, 3000);
  span(l, inT, outT);
  var v = o.vertical;
  fx(l, "Fractal Noise", { "Fractal Type": 1, "Noise Type": 1, "Contrast": 480, "Brightness": -(o.thin || 150),
    "Transform/Uniform Scaling": 0, "Transform/Scale Width": v ? (o.density || 4) : 9000, "Transform/Scale Height": v ? 9000 : (o.density || 4),
    "Transform/Offset Turbulence": v ? "=[1500, 1500 + time * " + (o.speed || 2000) + "]" : "=[1500 + time * " + (o.speed || -9000) + ", 1500]", "Complexity": 1,
    "Evolution": "=posterizeTime(15); time * 2000" });
  setv(l.transform, { "Position": [W / 2, H / 2], "Rotation": o.angle || 0 });
  l.blendingMode = BlendingMode.SCREEN;
  return l;
}

// Original summoning circle (square precomp, drawn on with trim paths). Composite with ADD.
// o: {size, color:[r,g,b], glyphs:[...], drawAt, drawDur}
function summoningCircleComp(name, dur, o) {
  o = o || {};
  var S = o.size || 2000, C = S / 2, col = (o.color || [1, 0.32, 0.18]).concat([1]);
  var t0 = o.drawAt || 0, dd = o.drawDur || 0.6;
  var c = newComp(name, dur, S, S);
  function ringLayer(label, diam, width, dashes, spin, delay) {
    var l = c.layers.addShape();
    l.name = label;
    var g = l.property("Contents").addProperty("ADBE Vector Group");
    setv(g.property("Contents").addProperty("ADBE Vector Shape - Ellipse"), { "Size": [diam, diam] });
    var st = g.property("Contents").addProperty("ADBE Vector Graphic - Stroke");
    setv(st, { "Color": col, "Stroke Width": width * (o.weight || 1) });
    if (dashes) setv(st, { "Dashes/Dash": dashes[0], "Dashes/Gap": dashes[1] });
    var tr = l.property("Contents").addProperty("ADBE Vector Filter - Trim");
    keys(tr.property("End"), [[t0 + delay, 0, "out"], [t0 + delay + dd, 100]]);
    setv(l.transform, { "Position": [C, C], "Rotation": "=time * " + spin });
    return l;
  }
  function polyLayer(label, radius, rot, spin, delay) {
    var l = c.layers.addShape();
    l.name = label;
    var g = l.property("Contents").addProperty("ADBE Vector Group");
    var star = g.property("Contents").addProperty("ADBE Vector Shape - Star");
    setv(star, { "Type": 2, "Points": 3, "Outer Radius": radius });
    setv(g.property("Contents").addProperty("ADBE Vector Graphic - Stroke"), { "Color": col, "Stroke Width": 9 * (o.weight || 1) });
    var tr = l.property("Contents").addProperty("ADBE Vector Filter - Trim");
    keys(tr.property("End"), [[t0 + delay, 0, "out"], [t0 + delay + dd, 100]]);
    setv(l.transform, { "Position": [C, C], "Rotation": "=" + rot + " + time * " + spin });
    return l;
  }
  ringLayer("Outer ring", S * 0.95, 16, null, 6, 0);
  ringLayer("Tick ring", S * 0.9, 46, [6, 34], -10, 0.05);
  ringLayer("Second ring", S * 0.86, 5, null, 6, 0.1);
  ringLayer("Inner ring", S * 0.6, 10, null, -14, 0.18);
  ringLayer("Dot ring", S * 0.54, 14, [2, 40], 20, 0.22);
  polyLayer("Triangle A", S * 0.3, 0, -18, 0.26);
  polyLayer("Triangle B", S * 0.3, 60, -18, 0.3);
  ringLayer("Core ring", S * 0.15, 12, null, 40, 0.34);
  var glyphs = o.glyphs || ["結", "界", "封", "陣", "結", "界", "封", "陣"];
  for (var i = 0; i < glyphs.length; i++) {
    var a = (i / glyphs.length) * Math.PI * 2;
    var tl = c.layers.addText(glyphs[i]);
    tl.name = "Glyph " + (i + 1);
    var d = tl.property("Source Text").value;
    d.font = "YuGothic-Bold"; d.fontSize = S * 0.06; d.applyFill = true; d.fillColor = col.slice(0, 3); d.applyStroke = false;
    d.justification = ParagraphJustification.CENTER_JUSTIFY;
    tl.property("Source Text").setValue(d);
    var r = tl.sourceRectAtTime(0, false);
    setv(tl.transform, { "Anchor Point": [r.left + r.width / 2, r.top + r.height / 2],
      "Position": [C + Math.sin(a) * S * 0.36, C - Math.cos(a) * S * 0.36], "Rotation": a * 180 / Math.PI });
    keys(tl.transform.property("Opacity"), [[t0 + 0.3 + i * 0.03, 0], [t0 + 0.4 + i * 0.03, 100]]);
  }
  var spinAll = adjustment(c, "Spin");
  fx(spinAll, "Transform", { "Rotation": "=time * 8" });
  var glow = adjustment(c, "Glow");
  fx(glow, "Glow", { "Glow Threshold": 20, "Glow Radius": S * 0.02, "Glow Intensity": 2.2, "Glow Colors": 2,
    "Color A": [1, 0.85, 0.6, 1], "Color B": col });
  return c;
}

// ---------- time ----------
// Time remap a footage layer: list of [compTime, sourceTime, ease?]. The layer runs to `dur`.
function remap(layer, list, dur) {
  layer.timeRemapEnabled = true;
  var p = layer.timeRemap;
  while (p.numKeys > 0) p.removeKey(1);
  keys(p, list);
  layer.outPoint = dur;
  return layer;
}

// Manga ink look over [inT, outT]: grey tones posterised into screentone steps with inked edges.
// makeLayer() must return a fresh copy of the picture (e.g. the plate with the same remap).
function mangaInk(comp, makeLayer, inT, outT, o) {
  o = o || {};
  var tones = makeLayer();
  tones.name = "Manga tones";
  span(tones, inT, outT);
  fx(tones, "Black & White", {});
  fx(tones, "Levels", { "Input Black": o.black || 0.18, "Input White": o.white || 0.78, "Gamma": 1.1 });
  fx(tones, "Posterize", { "Level": o.levels || 4 });
  fx(tones, "Sharpen", { "Sharpen Amount": 40 });
  if (!o.edges) return [tones];
  var lines = makeLayer();
  lines.name = "Manga lines";
  span(lines, inT, outT);
  fx(lines, "Gaussian Blur", { "Blurriness": 3 });
  fx(lines, "Find Edges", {});
  fx(lines, "Black & White", {});
  fx(lines, "Levels", { "Input Black": 0.8, "Input White": 0.97, "Gamma": 1.0 });
  lines.blendingMode = BlendingMode.MULTIPLY;
  setv(lines.transform, { "Opacity": o.edges });
  return [tones, lines];
}

function save(path) {
  app.project.save(new File(path));
}
