// Small offline rasterizer for the gallery thumbnails and no-WebGL fallback.
// Use the same mesh and orbit as the interactive view, with a diffuse key
// and rim light. Supersample once here instead of rendering four previews live.
import sharp from "sharp";
import { Vector3, Color } from "three";

export async function renderPoster(geometry, yaw, pitch, file) {
  const size = 1200;
  const pixels = Buffer.alloc(size * size * 4);
  const depth = new Float32Array(size * size).fill(-Infinity);
  const { position, normal, color } = geometry.attributes;
  const center = geometry.boundingBox.getCenter(new Vector3());
  const camera = new Vector3().setFromSphericalCoords(
    1,
    ((90 - pitch) * Math.PI) / 180,
    (yaw * Math.PI) / 180,
  );
  const right = new Vector3(0, 1, 0).cross(camera).normalize();
  const up = camera.clone().cross(right);
  const light = new Vector3(-0.5, 0.85, 0.65).normalize();
  const points = Array.from({ length: position.count }, (_, i) => {
    const p = new Vector3().fromBufferAttribute(position, i).sub(center);
    const n = new Vector3().fromBufferAttribute(normal, i);
    const c = new Color().fromBufferAttribute(color, i);
    const face = n.dot(camera);
    if (face < 0) n.negate();
    c.multiplyScalar(0.64 + 0.68 * Math.max(0, n.dot(light)) + 0.12 * n.y);
    c.addScalar(0.064 * (1 - Math.abs(face)) ** 4).convertLinearToSRGB();
    return { x: p.dot(right), y: -p.dot(up), z: p.dot(camera), c };
  });
  const scale =
    (size * 0.46) / points.reduce((max, p) => Math.max(max, Math.abs(p.x), Math.abs(p.y)), 0);
  for (const p of points) {
    p.x = p.x * scale + size / 2;
    p.y = p.y * scale + size / 2;
  }
  const idx = geometry.index.array;
  for (let i = 0; i < idx.length; i += 3) {
    const a = points[idx[i]],
      b = points[idx[i + 1]],
      c = points[idx[i + 2]];
    const dx = b.x - a.x,
      dy = b.y - a.y,
      ex = c.x - a.x,
      ey = c.y - a.y;
    const area = dx * ey - dy * ex;
    if (Math.abs(area) < 1e-6) continue;
    for (let y = Math.ceil(Math.min(a.y, b.y, c.y)); y <= Math.max(a.y, b.y, c.y); y++) {
      for (let x = Math.ceil(Math.min(a.x, b.x, c.x)); x <= Math.max(a.x, b.x, c.x); x++) {
        const u = ((x - a.x) * ey - (y - a.y) * ex) / area;
        const v = (dx * (y - a.y) - dy * (x - a.x)) / area;
        const w = 1 - u - v;
        if (u < 0 || v < 0 || w < 0) continue;
        const z = a.z * w + b.z * u + c.z * v;
        const j = y * size + x;
        if (z <= depth[j]) continue;
        depth[j] = z;
        let channel = 0;
        for (const k of ["r", "g", "b"])
          pixels[j * 4 + channel++] = Math.min(
            255,
            Math.round(255 * (a.c[k] * w + b.c[k] * u + c.c[k] * v)),
          );
        pixels[j * 4 + 3] = 255;
      }
    }
  }
  await sharp(pixels, { raw: { width: size, height: size, channels: 4 } })
    .resize(640)
    .webp({ quality: 88 })
    .toFile(file);
}
