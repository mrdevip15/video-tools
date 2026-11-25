// Export an HTML/SVG poster as a layer tree for poster_lint.py.
//
// This file is one function expression. Evaluate it in the page with the
// poster's CSS selector, for example with Playwright:
//   tree = page.evaluate(open("dom_tree.js").read(), "[data-poster]")
// or in any browser console:  (<paste this file>)("[data-poster]")
//
// Conventions it relies on (see references/tools/html.md):
// - the poster is one fixed-size element (default selector [data-poster]);
// - meaningful layers carry data-name="..." (artwork containers start with
//   Ilustrasi / Illustration / Art / Mockup so the lint treats their labels as
//   artwork);
// - stacking follows DOM order (avoid z-index tricks).
(selector) => {
  const root = document.querySelector(selector || "[data-poster]");
  if (!root) throw new Error("poster element not found: " + selector);
  const origin = root.getBoundingClientRect();
  let nextId = 1;

  const hex2 = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0").toUpperCase();
  function colour(str, extraAlpha = 1) {
    if (!str || str === "none" || str === "transparent") return null;
    let m = str.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
      const a = (p.length > 3 ? p[3] : 1) * extraAlpha;
      if (a <= 0) return null;
      return "#" + hex2(p[0]) + hex2(p[1]) + hex2(p[2]) + (a < 1 ? hex2(a * 255) : "");
    }
    m = str.match(/color\(srgb ([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[\s\/]+/).filter(Boolean).map(parseFloat);
      const a = (p.length > 3 ? p[3] : 1) * extraAlpha;
      if (a <= 0) return null;
      return "#" + hex2(p[0] * 255) + hex2(p[1] * 255) + hex2(p[2] * 255) + (a < 1 ? hex2(a * 255) : "");
    }
    return null;
  }
  function bounds(rect) {
    return { x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height };
  }
  function cssFills(cs) {
    const fills = [];
    const bg = colour(cs.backgroundColor);
    if (bg) fills.push({ type: "solid", color: bg });
    const img = cs.backgroundImage;
    if (img && img !== "none") {
      if (/url\(/.test(img)) fills.push({ type: "image" });
      if (/gradient\(/.test(img)) {
        const stops = (img.match(/rgba?\([^)]+\)/g) || []).map((c) => ({ color: colour(c) || "#00000000" }));
        if (stops.length) fills.push({ type: "linearGradient", stops });
      }
    }
    return fills;
  }
  function family(cs) {
    return (cs.fontFamily || "").split(",")[0].replace(/["']/g, "").trim();
  }
  function hasOwnText(el) {
    for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return true;
    return false;
  }
  function textNode(el, cs, name, fillColour) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const ranges = [];
    for (const d of el.querySelectorAll("*")) {
      const dcs = getComputedStyle(d);
      if (d.textContent.trim()) ranges.push({ fontSize: parseFloat(dcs.fontSize), fontFamily: family(dcs) });
    }
    return {
      id: nextId++, name, type: "TEXT", visible: cs.visibility !== "hidden",
      absoluteBounds: bounds(range.getBoundingClientRect()),
      characters: el.innerText !== undefined ? el.innerText : el.textContent,
      fontSize: parseFloat(cs.fontSize), fontFamily: family(cs),
      fontStyle: cs.fontWeight + (cs.fontStyle === "italic" ? " italic" : ""),
      textStyleRanges: ranges,
      fills: fillColour ? [{ type: "solid", color: fillColour }] : [],
    };
  }
  const SVG_TYPES = { rect: "RECTANGLE", circle: "ELLIPSE", ellipse: "ELLIPSE", line: "LINE",
    polyline: "VECTOR", polygon: "POLYGON", path: "VECTOR", image: "RECTANGLE", g: "GROUP", svg: "FRAME" };

  function walk(el, isRoot) {
    const cs = getComputedStyle(el);
    if (cs.display === "none") return null;
    const tag = el.tagName.toLowerCase();
    const name = el.dataset ? (el.dataset.name || el.getAttribute("aria-label") || el.id || "") : (el.getAttribute("data-name") || el.id || "");
    const rect = el.getBoundingClientRect();
    const base = { name, visible: cs.visibility !== "hidden", opacity: parseFloat(cs.opacity) };
    const inSvg = el instanceof SVGElement;

    if (inSvg && tag !== "svg") {
      if (tag === "text") return { ...textNode(el, cs, name, colour(cs.fill, parseFloat(cs.fillOpacity))), ...base, type: "TEXT" };
      if (["defs", "clippath", "mask", "lineargradient", "radialgradient", "style", "title"].includes(tag)) return null;
      const node = { id: nextId++, ...base, type: SVG_TYPES[tag] || "VECTOR", absoluteBounds: bounds(rect), fills: [], strokes: [] };
      if (tag === "image") node.fills.push({ type: "image" });
      else {
        const f = colour(cs.fill, parseFloat(cs.fillOpacity));
        if (f && tag !== "line" && tag !== "polyline") node.fills.push({ type: "solid", color: f });
        else if (/url\(/.test(cs.fill)) node.fills.push({ type: "linearGradient", stops: [] });
      }
      const s = colour(cs.stroke, parseFloat(cs.strokeOpacity));
      if (s && parseFloat(cs.strokeWidth) > 0) { node.strokes.push({ type: "solid", color: s }); node.strokeWeight = parseFloat(cs.strokeWidth); }
      if (tag === "g") node.children = [...el.children].map((c) => walk(c)).filter(Boolean);
      return node;
    }

    if (tag === "img" || tag === "video" || tag === "canvas" || tag === "picture") {
      return { id: nextId++, ...base, type: "RECTANGLE", absoluteBounds: bounds(rect), fills: [{ type: "image" }] };
    }

    const fills = cssFills(cs);
    const node = {
      id: nextId++, ...base, type: fills.length || isRoot || tag === "svg" ? "FRAME" : "GROUP",
      absoluteBounds: bounds(rect), fills,
      clip: ["hidden", "clip"].includes(cs.overflow) || ["hidden", "clip"].includes(cs.overflowX) || tag === "svg",
      children: [],
    };
    const bw = parseFloat(cs.borderTopWidth) || 0;
    const bc = colour(cs.borderTopColor);
    if (bw > 0 && bc && cs.borderTopStyle !== "none") { node.strokes = [{ type: "solid", color: bc }]; node.strokeWeight = bw; }

    if (!inSvg && hasOwnText(el)) {
      const t = textNode(el, cs, name, colour(cs.color));
      // a plain text element becomes one TEXT layer; one with its own
      // background or border stays a frame holding the text
      if (!fills.length && !node.strokes && !isRoot) return { ...t, opacity: base.opacity };
      node.children.push(t);
      return node;
    }
    for (const c of el.children) {
      const k = walk(c);
      if (k) node.children.push(k);
    }
    return node;
  }

  const tree = walk(root, true);
  tree.name = tree.name || "Poster";
  tree.absoluteBounds = { x: 0, y: 0, width: origin.width, height: origin.height };
  return tree;
}
