import { binPath, cliVersion, isEphemeralInstall } from '../bin-path.js';
import { readConfig, writeConfig } from '../config.js';
import {
  EACCES_HELP,
  globalInstallCommand,
  installGlobally,
  installGloballyWithSudo,
  npmGlobalRoot,
  npmGlobalWritable,
} from '../npm-global.js';
import { askYesNo } from '../prompt.js';
import { checkLatestNow, isNewerVersion } from '../update-check.js';

const CHANGELOG_URL = 'https://tokengraph.app/changelog/';

export type InstallKind = 'npm' | 'npx' | 'other';

export interface UpdateDeps {
  /** Read from disk on every call, so after an install it reports what is really there. */
  currentVersion: () => string;
  latestVersion: () => Promise<string | null>;
  kind: () => Promise<InstallKind>;
  install: (version: string) => Promise<number>;
  /** False when npm's global folder is not this user's to write (root-owned on Linux with the distribution's Node). */
  canWriteGlobal: () => Promise<boolean>;
  /** `sudo npm install -g …` on this terminal; null where sudo cannot ask for a password (the terminal view). */
  sudoInstall: ((version: string) => Promise<number>) | null;
  confirm: (question: string) => Promise<boolean>;
  interactive: boolean;
}

function comparable(path: string): string {
  return path.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase();
}

/**
 * How this copy was installed. Only a copy inside npm's own global folder is `npm`: running `npm install -g` for a
 * project's dependency, a checkout or another package manager's copy would add a second tokengraph and update neither.
 */
export function installKind(bin: string, npmGlobalRoot: string | null): InstallKind {
  if (isEphemeralInstall(bin)) return 'npx';
  if (npmGlobalRoot === null) return 'other';
  return comparable(bin).startsWith(`${comparable(npmGlobalRoot)}/tokengraph/`) ? 'npm' : 'other';
}

const DEFAULT_DEPS: UpdateDeps = {
  currentVersion: cliVersion,
  latestVersion: () => checkLatestNow(),
  kind: async () => installKind(binPath(), await npmGlobalRoot()),
  install: installGlobally,
  canWriteGlobal: npmGlobalWritable,
  sudoInstall: process.platform === 'win32' ? null : installGloballyWithSudo,
  confirm: (question) => askYesNo(question),
  get interactive() {
    return process.stdin.isTTY === true && process.stdout.isTTY === true;
  },
};

/** `tokengraph update`: always asks npm now, installs only a copy npm manages, and only after a yes. */
export async function runUpdate(options: { yes: boolean }, overrides: Partial<UpdateDeps> = {}): Promise<number> {
  const deps: UpdateDeps = { ...DEFAULT_DEPS, ...overrides };
  const current = deps.currentVersion();
  const latest = await deps.latestVersion();
  if (latest === null) {
    console.error('Could not reach the npm registry. Check your connection and try again.');
    return 1;
  }
  if (!isNewerVersion(latest, current)) {
    console.log(`tokengraph ${current} is the latest version.`);
    return 0;
  }

  console.log(`tokengraph ${latest} is available (you have ${current}).`);
  console.log(`What's new: ${CHANGELOG_URL}#v${latest}`);
  const kind = await deps.kind();
  if (kind === 'npx') {
    console.log('This copy runs through npx, so there is nothing to install. Start the new version with:');
    console.log('  npx tokengraph@latest');
    return 0;
  }
  if (kind === 'other') {
    console.log('This copy was not installed globally with npm. Update it the way you installed it, for example:');
    console.log('  npm install -g tokengraph@latest');
    return 0;
  }

  // A global folder owned by root (Node from a Linux distribution's packages) fails npm with EACCES, so say so first.
  const sudo = !(await deps.canWriteGlobal());
  const command = globalInstallCommand(latest, sudo);
  if (sudo) {
    console.log("npm's global folder belongs to another user (root, when Node came from your system's packages).");
    if (deps.sudoInstall === null || (!deps.interactive && !options.yes)) {
      console.log(`Update it with: ${command}`);
      console.log(`To update without sudo from now on, see: ${EACCES_HELP}`);
      return 0;
    }
  }
  console.log(`This runs: ${command}`);
  if (!options.yes) {
    if (!deps.interactive) {
      console.log('Run `tokengraph update --yes` to install it.');
      return 0;
    }
    if (!(await deps.confirm(sudo ? 'Update now with sudo? (sudo asks for your password)' : 'Update now?'))) {
      console.log('Not updated.');
      return 0;
    }
  }
  const install = sudo ? deps.sudoInstall! : deps.install;
  if ((await install(latest)) !== 0) {
    console.error(`${sudo ? 'The update' : 'npm'} did not finish. Run it yourself: ${command}`);
    console.error(`If it was a permissions error (EACCES), see: ${EACCES_HELP}`);
    return 1;
  }
  const installed = deps.currentVersion();
  if (installed !== latest) {
    console.error(`npm finished, but this copy is still ${installed}. Run it yourself: ${command}`);
    return 1;
  }
  console.log(`Updated tokengraph to ${latest}.`);
  return 0;
}

/** `tokengraph update on|off`: the daily check. `tokengraph update` itself keeps working when it is off. */
export async function runUpdateSwitch(action: 'on' | 'off'): Promise<number> {
  const config = await readConfig();
  await writeConfig({ ...config, update: { check: action === 'on' } });
  console.log(
    action === 'on'
      ? 'Update checks are on: the terminal view asks the npm registry for the latest version once a day.'
      : 'Update checks are off: tokengraph will not contact the npm registry until you run `tokengraph update`.',
  );
  return 0;
}
