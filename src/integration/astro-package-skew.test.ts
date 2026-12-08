import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { findAstroPackageSkew, formatPackageSkew } from './astro-package-skew';

let root: string;

function pkg(dir: string, json: object) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify(json));
}

const nm = (...parts: string[]) => join(root, 'node_modules', ...parts);
const dastroDir = () => nm('dastro');

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'dastro-skew-'));
  pkg(root, { name: 'project' });
  pkg(nm('dastro'), { name: 'dastro' });
  pkg(nm('astro'), {
    name: 'astro',
    dependencies: {
      '@astrojs/internal-helpers': '^0.13.3',
      '@astrojs/telemetry': '^3.4.2',
      vite: '^8.4.0',
    },
  });
  pkg(nm('@astrojs/telemetry'), { version: '3.4.2' });
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('findAstroPackageSkew', () => {
  it('flags an adapter that resolves an older hoisted helper than astro', () => {
    // astro 7.4.14 + @astrojs/netlify 8.2.10 (pins internal-helpers 0.13.0)
    pkg(nm('@astrojs/netlify'), {
      name: '@astrojs/netlify',
      dependencies: { '@astrojs/internal-helpers': '0.13.0' },
    });
    pkg(nm('@astrojs/internal-helpers'), { version: '0.13.0' });
    pkg(nm('astro', 'node_modules', '@astrojs/internal-helpers'), {
      version: '0.13.3',
    });

    const skews = findAstroPackageSkew(
      root,
      ['@astrojs/netlify', '@astrojs/node'],
      dastroDir(),
    );

    expect(skews).toEqual([
      {
        name: '@astrojs/internal-helpers',
        astroVersion: '0.13.3',
        others: [{ from: '@astrojs/netlify', version: '0.13.0' }],
      },
    ]);
    expect(formatPackageSkew(skews)).toContain('npm update @astrojs/netlify');
  });

  it('accepts a deduped tree', () => {
    pkg(nm('@astrojs/netlify'), {
      name: '@astrojs/netlify',
      dependencies: { '@astrojs/internal-helpers': '^0.13.2' },
    });
    pkg(nm('@astrojs/internal-helpers'), { version: '0.13.3' });

    expect(
      findAstroPackageSkew(root, ['@astrojs/netlify'], dastroDir()),
    ).toEqual([]);
  });

  it('resolves adapters nested under dastro', () => {
    pkg(nm('dastro', 'node_modules', '@astrojs/node'), {
      name: '@astrojs/node',
      dependencies: { '@astrojs/internal-helpers': '0.13.0' },
    });
    pkg(nm('dastro', 'node_modules', '@astrojs/internal-helpers'), {
      version: '0.13.0',
    });
    pkg(nm('@astrojs/internal-helpers'), { version: '0.13.3' });

    expect(
      findAstroPackageSkew(root, ['@astrojs/node'], dastroDir())[0]?.others,
    ).toEqual([{ from: '@astrojs/node', version: '0.13.0' }]);
  });

  it('ignores packages the adapters do not depend on', () => {
    pkg(nm('@astrojs/netlify'), { name: '@astrojs/netlify' });
    pkg(nm('@astrojs/internal-helpers'), { version: '0.13.0' });
    pkg(nm('astro', 'node_modules', '@astrojs/internal-helpers'), {
      version: '0.13.3',
    });

    expect(
      findAstroPackageSkew(root, ['@astrojs/netlify'], dastroDir()),
    ).toEqual([]);
  });
});
