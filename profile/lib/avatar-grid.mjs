import sharp from 'sharp';

/**
 * Read avatar photo and quantize it into a 40x40 grid of shades (0 = background, 1..6 = lightest..darkest).
 */
export async function buildAvatarGrid(avatarPath, gridSize = 40) {
  const { data, info } = await sharp(avatarPath)
    .resize(gridSize, gridSize, { fit: 'cover', position: 'top' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;

  // Estimate plain background color from top-left & top-right corners
  const cornerCoords = [
    [0, 0], [1, 0], [0, 1], [1, 1],
    [w - 1, 0], [w - 2, 0], [w - 1, 1], [w - 2, 1],
  ];
  let bgR = 0, bgG = 0, bgB = 0;
  for (const [cx, cy] of cornerCoords) {
    const idx = (cy * w + cx) * 3;
    bgR += data[idx];
    bgG += data[idx + 1];
    bgB += data[idx + 2];
  }
  bgR /= cornerCoords.length;
  bgG /= cornerCoords.length;
  bgB /= cornerCoords.length;

  const isBgLike = (x, y) => {
    const idx = (y * w + x) * 3;
    const dist = Math.hypot(data[idx] - bgR, data[idx + 1] - bgG, data[idx + 2] - bgB);
    return dist < 64;
  };

  // Flood-fill background from left, top, and right edges
  const bgMask = new Uint8Array(w * h);
  const queue = [];
  const push = (x, y) => {
    const p = y * w + x;
    if (bgMask[p]) return;
    if (isBgLike(x, y)) {
      bgMask[p] = 1;
      queue.push(x, y);
    }
  };

  for (let x = 0; x < w; x++) push(x, 0);
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const x = queue[head++];
    const y = queue[head++];
    if (x > 0) push(x - 1, y);
    if (x + 1 < w) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y + 1 < h) push(x, y + 1);
  }

  // Collect foreground luminances to stretch contrast nicely across shades 1..6
  const lums = [];
  const fgLums = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (bgMask[i]) continue;
    const idx = i * 3;
    const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    fgLums[i] = lum;
    lums.push(lum);
  }

  lums.sort((a, b) => a - b);
  const minLum = lums[Math.floor(lums.length * 0.04)] ?? 20;
  const maxLum = lums[Math.floor(lums.length * 0.96)] ?? 235;
  const span = Math.max(1, maxLum - minLum);

  const grid = [];
  for (let y = 0; y < h; y++) {
    const row = [];
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (bgMask[i]) {
        row.push(0);
      } else {
        const norm = Math.max(0, Math.min(1, (fgLums[i] - minLum) / span));
        // Invert so 1 = highlight, 6 = darkest feature (hair/glasses)
        const shade = Math.min(6, Math.max(1, Math.round((1 - norm) * 5) + 1));
        row.push(shade);
      }
    }
    grid.push(row);
  }

  return grid;
}
