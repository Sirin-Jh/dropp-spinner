import { copyFileSync, cpSync, mkdirSync } from 'node:fs';

const output = new URL('./dist/', import.meta.url);
mkdirSync(output, { recursive: true });
copyFileSync(new URL('./index.html', import.meta.url), new URL('index.html', output));
copyFileSync(new URL('./admin.html', import.meta.url), new URL('admin.html', output));
cpSync(new URL('./public/', import.meta.url), new URL('public/', output), { recursive: true });
