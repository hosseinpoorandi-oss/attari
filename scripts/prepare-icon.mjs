// Uses the logo as the .exe icon when it is a PNG of at least 256x256.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';

const source = 'src/assets/logo-attari.png';
rmSync('build/icon.png', { force: true });

if (!existsSync(source)) {
  console.warn('No logo found: building with the default Electron icon.');
} else {
  const png = readFileSync(source);
  const isPng = png.subarray(1, 4).toString() === 'PNG';
  if (isPng && png.readUInt32BE(16) >= 256 && png.readUInt32BE(20) >= 256) {
    mkdirSync('build', { recursive: true });
    copyFileSync(source, 'build/icon.png');
  } else {
    console.warn('Logo must be a PNG of at least 256x256 to be used as the icon.');
  }
}
