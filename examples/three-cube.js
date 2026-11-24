const { renderThreeToVideo } = require('../src/three-runner');

const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { margin: 0; background-color: #0b0c10; overflow: hidden; }
    canvas { width: 100vw; height: 100vh; display: block; }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
</head>
<body>
<script>
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1280 / 720, 0.1, 1000);
  camera.position.set(2.5, 2.5, 4);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(1280, 720);
  document.body.appendChild(renderer.domElement);

  // Outer wireframe cube
  const outerGeo = new THREE.BoxGeometry(2, 2, 2);
  const outerEdges = new THREE.EdgesGeometry(outerGeo);
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, linewidth: 2 });
  const outerLine = new THREE.LineSegments(outerEdges, lineMat);
  scene.add(outerLine);

  // Inner wireframe cube (tesseract effect)
  const innerGeo = new THREE.BoxGeometry(1, 1, 1);
  const innerEdges = new THREE.EdgesGeometry(innerGeo);
  const innerMat = new THREE.LineBasicMaterial({ color: 0x88bbff, linewidth: 1 });
  const innerLine = new THREE.LineSegments(innerEdges, innerMat);
  scene.add(innerLine);

  window.renderFrame = function(progress) {
    const angle = progress * Math.PI * 2;
    outerLine.rotation.x = angle;
    outerLine.rotation.y = angle * 1.5;
    innerLine.rotation.x = -angle;
    innerLine.rotation.y = -angle * 1.5;
    renderer.render(scene, camera);
  };
</script>
</body>
</html>
`;

async function run() {
  console.log('[Example: Three.js 3D Wireframe Cube]');
  await renderThreeToVideo({
    width: 1280,
    height: 720,
    fps: 30,
    duration: 3,
    outputPath: 'out/three_cube.mp4',
    htmlContent
  });
}

if (require.main === module) {
  run().catch(console.error);
}

module.exports = run;
