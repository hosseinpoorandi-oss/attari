import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/** Small JSON file store with atomic writes. A damaged file throws instead of reading as empty. */
export class JsonStore<T> {
  constructor(private file: string, private fallback: () => T) {}

  read(): T {
    if (!existsSync(this.file)) return this.fallback();
    try {
      return JSON.parse(readFileSync(this.file, 'utf8')) as T;
    } catch {
      throw new Error('STORE_CORRUPT');
    }
  }

  write(value: T): void {
    mkdirSync(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(value, null, 2), { mode: 0o600 });
    renameSync(tmp, this.file);
  }
}
