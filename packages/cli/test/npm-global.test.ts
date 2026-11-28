import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { globalFolderWritable } from '../src/npm-global.js';

// Paths are built with the host's join, as the code builds them, so the test holds on Windows runners too.
const ROOT = join('/', 'usr', 'lib', 'node_modules');
const PACKAGE = join(ROOT, 'tokengraph');
const BIN = join(dirname(dirname(ROOT)), 'bin');

function check(readOnly: readonly string[], existing: readonly string[] = [ROOT, PACKAGE, BIN], platform: NodeJS.Platform = 'linux') {
  return globalFolderWritable(ROOT, {
    platform,
    exists: (path) => existing.includes(path),
    canWrite: async (path) => !readOnly.includes(path),
  });
}

describe('globalFolderWritable', () => {
  it('is true when npm can write the package, its folder and the bin folder', async () => {
    expect(await check([])).toBe(true);
  });

  it('is false when any of them belongs to another user (Node from a Linux distribution)', async () => {
    expect(await check([ROOT])).toBe(false);
    expect(await check([PACKAGE])).toBe(false);
    expect(await check([BIN])).toBe(false);
  });

  it('does not ask about a folder that is not there yet', async () => {
    expect(await check([PACKAGE], [ROOT, BIN])).toBe(true);
  });

  it('never asks on Windows, where the global folder is in the user profile', async () => {
    expect(await check([ROOT, PACKAGE, BIN], [ROOT, PACKAGE, BIN], 'win32')).toBe(true);
  });
});
