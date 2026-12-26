import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const MEDIA_DIR = path.resolve('public/images/migrated');
const THRESHOLD_BYTES = 350 * 1024; // Optimize files larger than 350 KB

async function main() {
  const files = await fs.readdir(MEDIA_DIR);
  let beforeTotal = 0;
  let afterTotal = 0;
  let optimized = 0;

  for (const name of files) {
    const ext = path.extname(name).toLowerCase();
    if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) continue;
    const full = path.join(MEDIA_DIR, name);
    const stat = await fs.stat(full);
    if (stat.size < THRESHOLD_BYTES) continue;

    try {
      const input = await fs.readFile(full);
      const meta = await sharp(input).metadata();
      let pipeline = sharp(input).rotate();
      if (meta.width && meta.width > 1600) {
        pipeline = pipeline.resize({ width: 1600, withoutEnlargement: true });
      }

      let output;
      if (ext === '.png') {
        // Palette-quantized lossless-looking PNG drastically cuts 2MB photo PNGs while preserving exact .png filename
        output = await pipeline.png({ compressionLevel: 9, palette: true, quality: 82, effort: 8 }).toBuffer();
      } else if (ext === '.webp') {
        output = await pipeline.webp({ quality: 78, effort: 5 }).toBuffer();
      } else {
        output = await pipeline.jpeg({ quality: 78, mozjpeg: true }).toBuffer();
      }

      if (output.length < stat.size * 0.92) {
        await fs.writeFile(full, output);
        beforeTotal += stat.size;
        afterTotal += output.length;
        optimized++;
        console.log(
          `Optimized ${name}: ${(stat.size / 1024).toFixed(0)} KB -> ${(output.length / 1024).toFixed(0)} KB (-${Math.round((1 - output.length / stat.size) * 100)}%)`
        );
      }
    } catch (err) {
      console.warn(`Skipped ${name}: ${err.message}`);
    }
  }

  console.log(
    `\nDone! Optimized ${optimized} files: ${(beforeTotal / 1024 / 1024).toFixed(2)} MB -> ${(afterTotal / 1024 / 1024).toFixed(2)} MB (saved ${((beforeTotal - afterTotal) / 1024 / 1024).toFixed(2)} MB).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
