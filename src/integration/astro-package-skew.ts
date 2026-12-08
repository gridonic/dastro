import { existsSync, readFileSync } from 'fs';
import { dirname, join } from 'path';

/*
 * Astro and its adapters share `@astrojs/*` helper packages (e.g.
 * `@astrojs/internal-helpers`). The adapters bundle the server but leave those
 * helpers as outside imports, so at runtime the function loads the copy hoisted
 * to the project's top-level `node_modules`. When a project bumps `astro` but
 * the lockfile keeps an older adapter that pins an older helper, npm nests the
 * newer helper under `astro/node_modules` and hoists the old one: local builds
 * pass, the deployed function crashes on start (missing export).
 *
 * This compares, for each `@astrojs/*` dependency of astro, the version astro
 * resolves with the version each adapter resolves.
 */

export interface PackageSkew {
  name: string;
  astroVersion: string;
  others: { from: string; version: string }[];
}

interface PackageJson {
  name?: string;
  version?: string;
  dependencies?: Record<string, string>;
}

function readJson(path: string): PackageJson | undefined {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return undefined;
  }
}

/**
 * Directory of `name` as Node resolves it from `fromDir` (walks up the
 * `node_modules` folders, ignores package `exports`).
 */
export function resolvePackageDir(
  name: string,
  fromDir: string,
): string | undefined {
  let dir = fromDir;
  for (;;) {
    const candidate = join(dir, 'node_modules', name);
    if (existsSync(join(candidate, 'package.json'))) return candidate;
    const parent = dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}

export function findAstroPackageSkew(
  projectRoot: string,
  adapters: string[],
  dastroDir: string,
): PackageSkew[] {
  const astroDir = resolvePackageDir('astro', projectRoot);
  if (!astroDir) return [];
  const astroDeps = readJson(join(astroDir, 'package.json'))?.dependencies;
  if (!astroDeps) return [];

  const adapterDirs = adapters
    .map((name) => ({ name, dir: resolvePackageDir(name, dastroDir) }))
    .filter((a): a is { name: string; dir: string } => !!a.dir);

  const versionFrom = (name: string, dir: string) => {
    const pkgDir = resolvePackageDir(name, dir);
    return pkgDir && readJson(join(pkgDir, 'package.json'))?.version;
  };

  const skews: PackageSkew[] = [];
  for (const name of Object.keys(astroDeps)) {
    if (!name.startsWith('@astrojs/')) continue;
    const astroVersion = versionFrom(name, astroDir);
    if (!astroVersion) continue;

    const others = adapterDirs
      .filter(
        (a) =>
          readJson(join(a.dir, 'package.json'))?.dependencies?.[name] !==
          undefined,
      )
      .map((a) => ({ from: a.name, version: versionFrom(name, a.dir) }))
      .filter(
        (o): o is { from: string; version: string } =>
          !!o.version && o.version !== astroVersion,
      );

    if (others.length > 0) skews.push({ name, astroVersion, others });
  }
  return skews;
}

export function formatPackageSkew(skews: PackageSkew[]): string {
  const lines = skews.map(
    (s) =>
      `  ${s.name}: astro uses ${s.astroVersion}, ${s.others
        .map((o) => `${o.from} uses ${o.version}`)
        .join(', ')}`,
  );
  const adapters = [
    ...new Set(skews.flatMap((s) => s.others.map((o) => o.from))),
  ];
  return [
    'astro and its adapter resolve different versions of shared packages:',
    ...lines,
    'The deployed server function would load the wrong copy and crash on start.',
    `Fix: npm update ${adapters.join(' ')} (then check: npm ls ${skews
      .map((s) => s.name)
      .join(' ')})`,
  ].join('\n');
}
