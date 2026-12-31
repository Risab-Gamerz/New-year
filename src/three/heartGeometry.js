import * as THREE from 'three';

/**
 * 3D heart geometry built from bezier curves and extruded with a soft bevel.
 * `full` is a single solid heart. `left` and `right` are halves that meet at
 * the centre seam, so the finale can open them like wings.
 * The heart is about 2.4 units wide and 2.1 units tall after scaling.
 */
export function createHeartGeometry(part = 'full') {
  const shape = new THREE.Shape();

  if (part === 'full') {
    shape.moveTo(5, 5);
    shape.bezierCurveTo(5, 5, 4, 0, 0, 0);
    shape.bezierCurveTo(-6, 0, -6, 7, -6, 7);
    shape.bezierCurveTo(-6, 11, -3, 15.4, 5, 19);
    shape.bezierCurveTo(12, 15.4, 16, 11, 16, 7);
    shape.bezierCurveTo(16, 7, 16, 0, 10, 0);
    shape.bezierCurveTo(7, 0, 5, 5, 5, 5);
  } else if (part === 'right') {
    shape.moveTo(5, 5);
    shape.lineTo(5, 19);
    shape.bezierCurveTo(12, 15.4, 16, 11, 16, 7);
    shape.bezierCurveTo(16, 7, 16, 0, 10, 0);
    shape.bezierCurveTo(7, 0, 5, 5, 5, 5);
  } else {
    shape.moveTo(5, 5);
    shape.bezierCurveTo(5, 5, 4, 0, 0, 0);
    shape.bezierCurveTo(-6, 0, -6, 7, -6, 7);
    shape.bezierCurveTo(-6, 11, -3, 15.4, 5, 19);
    shape.lineTo(5, 5);
  }

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 4.2,
    bevelEnabled: true,
    bevelSegments: 5,
    bevelSize: 0.85,
    bevelThickness: 0.85,
    curveSegments: 28,
  });

  if (part === 'full') {
    geometry.scale(0.1, 0.1, 0.1);
    geometry.center();
  } else {
    // Pivot each half on the centre seam so it can swing open.
    geometry.translate(-5, -9.5, -2.1);
    geometry.scale(0.1, 0.1, 0.1);
  }
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
