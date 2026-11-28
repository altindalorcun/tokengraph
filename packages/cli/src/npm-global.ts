import { spawn, type ChildProcess, type StdioOptions } from 'node:child_process';
import { constants, existsSync } from 'node:fs';
import { access, realpath } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { forwardLines } from './child-output.js';

const NPM_ROOT_TIMEOUT_MS = 10_000;

// npm is npm.cmd on Windows, and Node only starts a .cmd through a shell. Callers pass fixed text plus a version
// that matched a release pattern, so nothing a user typed reaches that shell.
export function spawnNpm(args: readonly string[], stdio: StdioOptions): ChildProcess {
  if (process.platform === 'win32') return spawn(`npm ${args.join(' ')}`, { shell: true, stdio, windowsHide: true });
  return spawn('npm', args, { stdio });
}

/** npm's global node_modules folder (`npm root -g`), resolved through symlinks, or null when npm cannot say. */
export function npmGlobalRoot(): Promise<string | null> {
  return new Promise((resolve) => {
    const child = spawnNpm(['root', '-g'], ['ignore', 'pipe', 'ignore']);
    const timer = setTimeout(() => child.kill(), NPM_ROOT_TIMEOUT_MS);
    let out = '';
    child.stdout?.on('data', (chunk: Buffer) => (out += chunk.toString('utf8')));
    child.on('error', () => resolve(null));
    child.on('close', (code) => {
      clearTimeout(timer);
      const root = out.trim();
      if (code !== 0 || root === '') return resolve(null);
      // Compared with the entry script's path, which Node has already resolved through any symlink.
      realpath(root).then(resolve, () => resolve(root));
    });
  });
}

/** Where `npm install -g tokengraph` puts the entry script, inside npm's global root. */
export function globalBinPath(npmRoot: string): string {
  return join(npmRoot, 'tokengraph', 'bundle', 'bin.js');
}

/** npm's guide to a global folder of your own, for people who would rather not use sudo. */
export const EACCES_HELP = 'https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally';

export interface WritableDeps {
  platform: NodeJS.Platform;
  /** True when this process may write `path`; a path that does not exist is not asked about. */
  canWrite: (path: string) => Promise<boolean>;
  exists: (path: string) => boolean;
}

const DEFAULT_WRITABLE_DEPS: WritableDeps = {
  platform: process.platform,
  canWrite: (path) => access(path, constants.W_OK).then(() => true, () => false),
  exists: existsSync,
};

/**
 * Whether `npm install -g` can replace tokengraph in `npmRoot` without root: npm writes the package folder, the
 * folder holding it, and the `bin` folder beside `lib` (`<prefix>/lib/node_modules` → `<prefix>/bin`). Node from a
 * Linux distribution's packages puts all three under `/usr`, owned by root. Windows keeps them in the user's profile.
 */
export async function globalFolderWritable(npmRoot: string, overrides: Partial<WritableDeps> = {}): Promise<boolean> {
  const deps = { ...DEFAULT_WRITABLE_DEPS, ...overrides };
  if (deps.platform === 'win32') return true;
  const paths = [npmRoot, join(npmRoot, 'tokengraph'), join(dirname(dirname(npmRoot)), 'bin')];
  for (const path of paths) {
    if (deps.exists(path) && !(await deps.canWrite(path))) return false;
  }
  return true;
}

/** `globalFolderWritable` for npm's own global folder; true when npm cannot say where it is (npm will report it). */
export async function npmGlobalWritable(): Promise<boolean> {
  const root = await npmGlobalRoot();
  return root === null ? true : globalFolderWritable(root);
}

/**
 * `npm install -g tokengraph@<version>`. Resolves with npm's exit code. npm's own output goes to this terminal, or
 * line by line to `output` when given (the terminal view, which owns the screen); npm then gets no stdin either.
 */
export function installGlobally(version: string, output?: (line: string) => void): Promise<number> {
  return new Promise((resolve) => {
    const child = spawnNpm(['install', '-g', `tokengraph@${version}`], output ? ['ignore', 'pipe', 'pipe'] : 'inherit');
    if (output) {
      forwardLines(child.stdout, output);
      forwardLines(child.stderr, output);
    }
    child.on('error', () => resolve(1));
    child.on('close', (code) => resolve(code ?? 1));
  });
}

/**
 * `sudo npm install -g tokengraph@<version>` on this terminal, where sudo can ask for the password itself. Only
 * after the person said yes to that exact command, never from the terminal view (it owns stdin) and never on Windows.
 */
export function installGloballyWithSudo(version: string): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn('sudo', ['npm', 'install', '-g', `tokengraph@${version}`], { stdio: 'inherit' });
    child.on('error', () => resolve(1));
    child.on('close', (code) => resolve(code ?? 1));
  });
}

/** The command a person types when the global folder is not theirs. */
export function globalInstallCommand(version: string, sudo: boolean): string {
  return `${sudo ? 'sudo ' : ''}npm install -g tokengraph@${version}`;
}
