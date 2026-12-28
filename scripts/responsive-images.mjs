import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';
import sharp from 'sharp';

// The CMS stores public paths. Keep each original URL as a fallback and for full-size viewing.
async function variants(input, output) {
  const bytes = await readFile(input);
  const image = sharp(bytes);
  const info = await image.metadata();
  if (info.pages > 1) return '';
  const width = info.autoOrient.width;
  const widths = [128, 256, 480, 768, 1080, 1536].filter(n => n < width);
  if (width <= 1536) widths.push(width);
  const candidates = [];
  for (const size of widths) {
    const webp = await image.clone().autoOrient().resize({ width: size })
      .webp({ quality: 82 }).toBuffer();
    if (webp.length >= bytes.length) continue;
    const hash = createHash('sha256').update(webp).digest('hex').slice(0, 16);
    const name = `${hash}-${size}.webp`;
    await writeFile(join(output, name), webp);
    candidates.push(`/_astro/${name} ${size}w`);
  }
  return candidates.join(', ');
}

function* images(node) {
  if (node.tagName === 'img') yield node;
  for (const child of node.childNodes || []) yield* images(child);
}

export default function responsiveImages() {
  return {
    name: 'school-responsive-images',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const output = join(root, '_astro');
        await mkdir(output, { recursive: true });
        const files = await readdir(root, { recursive: true });
        const available = new Set(files.filter(path => /^assets\/img\/.+\.(png|jpe?g|webp)$/i.test(path)));
        const cache = new Map();
        for (const path of files.filter(path => path.endsWith('.html'))) {
          const file = join(root, path);
          let html = await readFile(file, 'utf8');
          if (!html.includes('data-sizes=')) continue;
          const changes = [];
          for (const img of images(parse(html, { sourceCodeLocationInfo: true }))) {
            const marker = img.sourceCodeLocation?.attrs?.['data-sizes'];
            if (!marker) continue;
            const attrs = Object.fromEntries(img.attrs.map(a => [a.name, a.value]));
            let replacement = '';
            if (!attrs.srcset && attrs.src?.startsWith('/assets/img/')) {
              let key = attrs.src.slice(1);
              try { key = decodeURIComponent(key); } catch { /* Keep a literal percent in a file name. */ }
              if (available.has(key)) {
                if (!cache.has(key)) cache.set(key, await variants(join(root, key), output));
                const srcset = cache.get(key);
                if (srcset) {
                  const sizes = html.slice(marker.startOffset, marker.endOffset).replace(/^data-/, '');
                  replacement = `${sizes} srcset="${srcset}"`;
                }
              }
            }
            changes.push({ ...marker, replacement });
          }
          // Replace only the marked attribute, preserving Astro's scripts, escaping and hydration data.
          for (const {startOffset, endOffset, replacement} of changes.reverse()) {
            html = html.slice(0, startOffset) + replacement + html.slice(endOffset);
          }
          if (changes.length) await writeFile(file, html);
        }
        logger.info(`Processed ${cache.size} local school images`);
      },
    },
  };
}
