const fs = require("fs");
const path = require("path");
const { PNG } = require("pngjs");

const root = path.resolve(__dirname, "..");
const input = path.join(root, "outputs", "assets", "tug-of-war-kids.png");
const output = path.join(root, "outputs", "assets", "tug-of-war-kids-detail.png");

async function main() {
  const png = PNG.sync.read(fs.readFileSync(input));
  const { width, height, data } = png;
  const channels = 4;
  const visited = new Uint8Array(width * height);
  const queue = [];
  let head = 0;

  const isBackground = (p) => {
    const i = p * channels;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    return a > 0 && r > 225 && g > 225 && b > 225 && Math.abs(r - g) < 12 && Math.abs(g - b) < 12;
  };

  const enqueue = (x, y) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const p = y * width + x;
    if (visited[p] || !isBackground(p)) return;
    visited[p] = 1;
    queue.push(p);
  };

  for (let x = 0; x < width; x += 1) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }

  for (let y = 0; y < height; y += 1) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < queue.length) {
    const p = queue[head];
    head += 1;
    const x = p % width;
    const y = Math.floor(p / width);
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;

  for (let p = 0; p < width * height; p += 1) {
    const i = p * channels;
    if (visited[p]) data[i + 3] = 0;

    if (data[i + 3] > 0) {
      const x = p % width;
      const y = Math.floor(p / width);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }

  const candidate = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p += 1) {
    const i = p * channels;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    candidate[p] = data[i + 3] > 0 && max > 226 && min > 220 && max - min < 12 ? 1 : 0;
  }

  const seen = new Uint8Array(width * height);
  const component = [];
  for (let p = 0; p < width * height; p += 1) {
    if (!candidate[p] || seen[p]) continue;

    component.length = 0;
    queue.length = 0;
    head = 0;
    seen[p] = 1;
    queue.push(p);
    let cMinX = width;
    let cMinY = height;
    let cMaxX = 0;
    let cMaxY = 0;

    while (head < queue.length) {
      const current = queue[head];
      head += 1;
      component.push(current);
      const x = current % width;
      const y = Math.floor(current / width);
      cMinX = Math.min(cMinX, x);
      cMaxX = Math.max(cMaxX, x);
      cMinY = Math.min(cMinY, y);
      cMaxY = Math.max(cMaxY, y);

      const neighbors = [current - width, current + width, current - 1, current + 1];
      for (const next of neighbors) {
        if (next < 0 || next >= width * height) continue;
        if ((current % width === 0 && next === current - 1) || (current % width === width - 1 && next === current + 1)) continue;
        if (!candidate[next] || seen[next]) continue;
        seen[next] = 1;
        queue.push(next);
      }
    }

    const cWidth = cMaxX - cMinX + 1;
    const cHeight = cMaxY - cMinY + 1;
    const centerX = (cMinX + cMaxX) / 2;
    const centerY = (cMinY + cMaxY) / 2;
    const largeBackgroundPatch =
      (component.length > 120 || cWidth > 22 || cHeight > 22) &&
      centerY < height * 0.72 &&
      centerX > width * 0.16 &&
      centerX < width * 0.84;
    if (largeBackgroundPatch) {
      for (const current of component) {
        data[current * channels + 3] = 0;
      }
    }
  }

  minX = width;
  minY = height;
  maxX = 0;
  maxY = 0;
  for (let p = 0; p < width * height; p += 1) {
    if (data[p * channels + 3] <= 0) continue;
    const x = p % width;
    const y = Math.floor(p / width);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }

  const pad = 8;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);

  fs.mkdirSync(path.dirname(output), { recursive: true });
  const cropWidth = maxX - minX + 1;
  const cropHeight = maxY - minY + 1;
  const crop = new PNG({ width: cropWidth, height: cropHeight });
  for (let y = 0; y < cropHeight; y += 1) {
    for (let x = 0; x < cropWidth; x += 1) {
      const source = ((minY + y) * width + (minX + x)) * channels;
      const target = (y * cropWidth + x) * channels;
      crop.data[target] = data[source];
      crop.data[target + 1] = data[source + 1];
      crop.data[target + 2] = data[source + 2];
      crop.data[target + 3] = data[source + 3];
    }
  }
  fs.writeFileSync(output, PNG.sync.write(crop));

  console.log(output);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
