
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

await mkdir('public', { recursive: true });

const source = 'public/favfavicon.svg';

const icons = [
    { size: 192, name: 'pwa-192x192.png' },
    { size: 512, name: 'pwa-512x512.png' },
    { size: 180, name: 'apple-touch-icon.png' },
];

for (const icon of icons) {
    await sharp(source)
        .resize(icon.size, icon.size)
        .png()
        .toFile(`public/${icon.name}`);

    console.log(`Created: ${icon.name}`);
}
