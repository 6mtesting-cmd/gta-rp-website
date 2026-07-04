import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const logoPath = join(root, "public/leonida-state-logo.png");

function isNeon(r, g, b, a) {
  return a > 128 && r > 140 && b > 70 && g < 140;
}

function isOuterMatte(r, g, b, a) {
  return a > 128 && r < 60 && g < 60 && b < 65 && !isNeon(r, g, b, a);
}

function removeOuterMatte(image) {
  const { data, info } = image;
  const { width, height } = info;
  const outside = new Uint8Array(width * height);
  const queue = [];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const offset = index * 4;
      if (data[offset + 3] < 128) {
        outside[index] = 1;
        queue.push([x, y]);
      }
    }
  }

  const directions = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const [x, y] = queue.pop();
    for (const [dx, dy] of directions) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
        continue;
      }

      const index = ny * width + nx;
      if (outside[index]) {
        continue;
      }

      const offset = index * 4;
      const r = data[offset];
      const g = data[offset + 1];
      const b = data[offset + 2];
      const a = data[offset + 3];
      if (!isOuterMatte(r, g, b, a)) {
        continue;
      }

      outside[index] = 1;
      queue.push([nx, ny]);
    }
  }

  for (let index = 0; index < width * height; index += 1) {
    if (!outside[index]) {
      continue;
    }
    data[index * 4 + 3] = 0;
  }

  return sharp(data, {
    raw: { width, height, channels: 4 },
  });
}

function encodeIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  const entries = [];
  let imageOffset = 6 + images.length * 16;

  for (const image of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(image.width >= 256 ? 0 : image.width, 0);
    entry.writeUInt8(image.height >= 256 ? 0 : image.height, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(image.png.length, 8);
    entry.writeUInt32LE(imageOffset, 12);
    entries.push(entry);
    imageOffset += image.png.length;
  }

  return Buffer.concat([header, ...entries, ...images.map((image) => image.png)]);
}

async function buildPng(size) {
  return cleanedLogo
    .clone()
    .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

const source = sharp(logoPath);
const { data, info } = await source
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const cleanedLogo = await removeOuterMatte({ data: Buffer.from(data), info });

await cleanedLogo.clone().png().toFile(logoPath);

const iconTargets = [
  { path: join(root, "src/app/icon.png"), size: 32 },
  { path: join(root, "src/app/apple-icon.png"), size: 180 },
];

for (const target of iconTargets) {
  await cleanedLogo
    .clone()
    .resize(target.size, target.size, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toFile(target.path);
}

const icoSizes = [16, 32, 48];
const icoImages = [];

for (const size of icoSizes) {
  const png = await buildPng(size);
  icoImages.push({ width: size, height: size, png });
}

const icoBuffer = encodeIco(icoImages);
writeFileSync(join(root, "public/favicon.ico"), icoBuffer);
writeFileSync(join(root, "src/app/favicon.ico"), icoBuffer);

console.log("Regenerated logo and favicon assets.");
