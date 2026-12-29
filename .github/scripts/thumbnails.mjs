// Run from the site root with Node 22+, ImageMagick and cwebp.
// Reuse each full-size image for the viewer. The narrow strips need only one file per work.
import { collections } from '../../src/catalog.js';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const paths = new Set(['src/catalog.js', '.github/scripts/thumbnails.mjs']);
for (const group of collections) {
  for (const work of group.works) {
    if (!work.strip) continue;
    const strip = work.frames.map(f => f.src ?? ('assets/fast/light-' + f.fx + '.webp'));
    if (!/^[a-z0-9]+$/.test(work.id) || strip.length < 2 ||
        strip.some(src => !/^(?:assets\/(?:fast\/)?|art\/)[a-z0-9.-]+\.webp$/.test(src))) {
      throw Error('Invalid thumbnail list for '+work.id);
    }
    strip.forEach(p => paths.add(p));
    const target = 'assets/fast/strip-' + work.id + '.webp';
    const png = execFileSync('magick', [...strip,'-strip','-resize','248x160^','-gravity','center',
      '-extent','248x160','-append','png:-'], {maxBuffer:8000000});
    execFileSync('cwebp', ['-quiet','-m','6','-q','82','-sharp_yuv','-o',target,'--','-'],{input:png});
    paths.add(target);
    console.log(target, strip.length);
  }
}
const manifest = [...paths].sort().map(p => createHash('sha256').update(readFileSync(p)).digest('hex')+'  '+p);
writeFileSync('.github/thumbnails.sha256',manifest.join('\n')+'\n');
