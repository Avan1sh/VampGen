/**
 * Generates responsive image variants and blur-up placeholders.
 *
 *   npm run images
 *
 * For every JPEG in `public/images`, writes AVIF + WebP at several widths into
 * `public/images/opt/`, and records a tiny inline base64 placeholder in
 * `src/lib/image-manifest.json`. The originals stay put as the final fallback.
 *
 * Output is committed so deploys stay fast and deterministic — re-run this only
 * when the source artwork changes.
 */
import { readdir, mkdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC_DIR = 'public/images';
const OUT_DIR = 'public/images/opt';
const MANIFEST = 'src/lib/image-manifest.json';

/** Widths that cover phone (1–3x), tablet and desktop slots. */
const WIDTHS = [400, 800, 1200];
const FORMATS = [
  { ext: 'avif', options: { quality: 50, effort: 4 } },
  { ext: 'webp', options: { quality: 72 } },
];

const kb = (bytes) => Math.round(bytes / 1024);

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const files = (await readdir(SRC_DIR)).filter((f) => /\.(jpe?g|png)$/i.test(f));
  if (files.length === 0) {
    console.log('No source images found.');
    return;
  }

  const manifest = {};
  let originalBytes = 0;
  let generatedBytes = 0;

  for (const file of files) {
    const srcPath = path.join(SRC_DIR, file);
    const base = file.replace(/\.[^.]+$/, '');
    const image = sharp(srcPath);
    const meta = await image.metadata();
    originalBytes += (await stat(srcPath)).size;

    // Never upscale: skip widths wider than the source.
    const widths = WIDTHS.filter((w) => w <= (meta.width ?? 0));
    if (widths.length === 0) widths.push(meta.width ?? WIDTHS[0]);

    const entry = { width: meta.width, height: meta.height, widths, formats: {} };

    for (const { ext, options } of FORMATS) {
      entry.formats[ext] = [];
      for (const w of widths) {
        const outName = `${base}-${w}.${ext}`;
        const outPath = path.join(OUT_DIR, outName);
        await sharp(srcPath).resize({ width: w }).toFormat(ext, options).toFile(outPath);
        generatedBytes += (await stat(outPath)).size;
        entry.formats[ext].push({ w, src: `/images/opt/${outName}` });
      }
    }

    // 16px-wide blurred thumbnail, inlined as a data URI for instant paint.
    const lqipBuffer = await sharp(srcPath).resize({ width: 16 }).blur(1).webp({ quality: 30 }).toBuffer();
    entry.lqip = `data:image/webp;base64,${lqipBuffer.toString('base64')}`;

    manifest[`/images/${file}`] = entry;
    console.log(`  ✓ ${file} → ${widths.length * FORMATS.length} variants (lqip ${lqipBuffer.length}b)`);
  }

  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');

  console.log(`\n${files.length} images processed`);
  console.log(`  originals   ${kb(originalBytes)} kB`);
  console.log(`  variants    ${kb(generatedBytes)} kB across ${WIDTHS.length} widths x ${FORMATS.length} formats`);
  console.log(`  manifest    ${MANIFEST}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
