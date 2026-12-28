import sharp from 'sharp';

// Refresh the small static assets used by both the dev server and production.
await sharp('public/assets/campus/entrance.webp')
  .resize(768)
  .webp({ quality: 86 })
  .toFile('public/assets/campus/entrance-768.webp');
await sharp('public/assets/img/logo.png')
  .resize(64, 64, { fit: 'contain', background: '#0000' })
  .png()
  .toFile('public/favicon.png');
