import { spawn } from 'node:child_process';
import { createServer } from 'vite';
import './build-main.mjs';

const server = await createServer();
await server.listen();

// cli.js downloads the Electron binary on first use if it is missing.
const child = spawn(process.execPath, ['node_modules/electron/cli.js', '.'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_DEV_SERVER_URL: 'http://localhost:5173/' },
});
child.on('close', async () => {
  await server.close();
  process.exit(0);
});
