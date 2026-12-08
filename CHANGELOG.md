### [3.4.1](https://github.com/gridonic/dastro/compare/v3.4.0...v3.4.1)

- fix(netlify): deployed function no longer crashes on start after an `astro` bump (`@astrojs/internal-helpers` does not provide `matchOrigin`): require `@astrojs/netlify@^8.2.14`, `@astrojs/node@^11.1.15` and `astro@^7.4.14`, see `3.4.1.instruction.patch`
- `astro build` fails when astro and an adapter resolve different versions of a shared `@astrojs/*` package (warning in dev), with the `npm update` command that fixes it
- fix: `RecordLink` in structured text applies `target`, `rel` and `title` from the CMS link meta; explicit props still win ([astro-boilerplate#37](https://github.com/gridonic/astro-boilerplate/issues/37))
- update `@astrojs/compiler-rs` to `^0.5.3` (astro 7.4.14 requires it)

### [3.4.0](https://github.com/gridonic/dastro/compare/v3.3.1...v3.4.0)

- add `i18n.preferLanguageFallbacks`: root resolution lets `languageFallbacks` win over an exact region match (`de-DE` → `de_CH`)
- fix: structured text renders without stray whitespace around inline nodes on Astro 7 (`zum <a> SBB </a> .` → `zum <a>SBB</a>.`, `<p> </p>` → `<p></p>`), `RecordLink` no longer pads its content ([astro-boilerplate#36](https://github.com/gridonic/astro-boilerplate/issues/36)); verified on 3 sites, about 540 pages, no differences besides whitespace. Check CMS content for missing spaces, see `3.4.0.instruction.patch`
- fix: re-enable client prerendering in local development
- fix(netlify): daily backup is safe against concurrent runs: it never deletes today's backup, skips the fork when `backup-<today>` already exists and succeeds when a concurrent run created it first; it only deletes environments named exactly `backup-YYYY-MM-DD` (sandboxes like `pre-backup-test` are no longer touched)
- fix(cli): `dastro upgrade` skips peer alignment when the project's range already fits (no more `astro: ^7.4.2 → ^7.0.0`)
- `dastro create`: point the new project's `AGENTS.md` at its own repo, start its version at `0.0.0`, seed the 404 page as noindex and drop the obsolete init-project hint
- add `scripts/find-glued-words.py` to find words glued together across inline tags in `compare-upgrade.sh` output
- update Node to `v24.23.0` (`.node-version`)
- add `AGENTS.md` with repo pointers

### [3.3.1](https://github.com/gridonic/dastro/compare/v3.3.0...v3.3.1)

- add `--base-ref` to `scripts/compare-upgrade.sh` to compare two refs of a project (e.g. an upgrade branch against `main`), see `RELEASING.md`
- consumer `AGENTS.md`: run the `dastro-verify` skill after changes, keep project-specific checks in `docs/agents/verify/`

### [3.3.0](https://github.com/gridonic/dastro/compare/v3.2.3...v3.3.0)

- add `i18n.localePrefix` (`'language'` default, `'locale'` for region locales like `/de-ch`), with the helpers `localePrefix`, `localeLangTag` and `localeFromPrefix` on `i18n()`
- add `i18n.languageFallbacks` and `i18n.localeCookie` to resolve the root redirect (`prefix-always`), with client helper `setLocaleCookie`
- add `i18n.xDefaultLocale` for an `x-default` hreflang in head and sitemap
- fix: the root redirect sorts `Accept-Language` by q-value, keeps the query string and is never cached (it was cached by the CDN without varying by language)
- fix: noindex pages get no hreflang and are left out of the hreflang cluster
- fix: head and sitemap share one hreflang cluster; head links follow the configured locale order, the sitemap lists no self-only hreflang
- `normalizedIsoLocale` is superseded by `localePrefix` / `localeLangTag` (not deprecated); switching is optional, see `3.3.0.instruction.patch`
- add `consumer-docs/i18n.md`
- add `scripts/compare-upgrade.sh` to compare a consumer project before and after a dastro upgrade, see `RELEASING.md`
- `dastro upgrade` ranks prereleases below their release when applying patches
- update minor and patch dependencies and `@astrojs/compiler-rs` to 0.5 (used by Astro 7.4)

### [3.2.3](https://github.com/gridonic/dastro/compare/v3.2.2...v3.2.3)

- fix(lefthook): resolve package-lock hash file per worktree

### [3.2.2](https://github.com/gridonic/dastro/compare/v3.2.1...v3.2.2)

- docs patch: rename CONTEXT.md to GLOSSARY.md

### [3.2.1](https://github.com/gridonic/dastro/compare/v3.2.0...v3.2.1)

- added patch instructions for new draft mode variable

### [3.2.0](https://github.com/gridonic/dastro/compare/v3.1.1...v3.2.0)

- add `DRAFT_MODE_ENABLED_BY_DEFAULT` to turn on draft mode by default (e.g. pre-launch stage, ignored in production), with a per-browser opt-out; `dastro create` enables it for stage contexts

### [3.1.1](https://github.com/gridonic/dastro/compare/v3.1.0...v3.1.1)

- update consumer docs

### [3.1.0](https://github.com/gridonic/dastro/compare/v3.0.0...v3.1.0)

- remove obsolete dastro-upgrade-all skill and associated docs, it is moved to our skills repo
- sync consumer docs and add 3.1.0 agent instructions
- update dependencies

### [3.0.0](https://github.com/gridonic/dastro/compare/v2.1.5...v3.0.0)

- BREAKING: Upgrade to Astro 7 (peer dependency now astro ^7.0.0)
- Major updates: @astrojs/netlify 8, @astrojs/node 11, @astrojs/alpinejs 1, @astrojs/compiler-rs 0.3, chalk 6, node-html-parser 9
- Set compressHTML: true (Astro 7 changed the default to 'jsx')
- Fix VideoPlayer radial gradient sass deprecation warning
- Minor/patch updates for remaining dependencies (graphql-codegen kept at current majors)

### [2.1.5](https://github.com/gridonic/dastro/compare/v2.1.4...v2.1.5)

- update dependencies to latest versions

### [2.1.4](https://github.com/gridonic/dastro/compare/v2.1.3...v2.1.4)

- fix(graphql-integration): regenerate types directly on .gql change instead of restarting the server
- feat(util): integrate `stripStega` for enhanced slug sanitization

### [2.1.3](https://github.com/gridonic/dastro/compare/v2.1.2...v2.1.3)

- i18n: refine alternate link generation for multi-locale pages

### [2.1.2](https://github.com/gridonic/dastro/compare/v2.1.1...v2.1.2)

- extend create command
- update dependencies to latest versions
- dd dynamic poster URL generation and style improvements for VideoAsset, allows setting max poster width

### [2.1.1](https://github.com/gridonic/dastro/compare/v2.1.0...v2.1.1)

- update dependencies

### [2.1.0](https://github.com/gridonic/dastro/compare/v2.0.2...v2.1.0)

- add 2.1.0 instruction patch to fix stale module issues in dev
- update dependencies
- add `.node-version` to package files

### [2.0.2](https://github.com/gridonic/dastro/compare/v2.0.1...v2.0.2)

- Improve upgrade mechanism and add skill for batch upgrading projects

### [2.0.1](https://github.com/gridonic/dastro/compare/v2.0.0...v2.0.1)

- update upgrader: detect and handle major peer-dependency bumps during dastro upgrades

### [2.0.0](https://github.com/gridonic/dastro/compare/v1.3.17...v2.0.0)

- **Upgrade to Astro v6**

### [1.3.17](https://github.com/gridonic/dastro/compare/v1.3.16...v1.3.17)

- Set local cache default to 1 minute. Idea: short by default, increase if necessary

### [1.3.16](https://github.com/gridonic/dastro/compare/v1.3.15...v1.3.16)

- update security patch of astro
- enhance URL handling with query params and hash support

### [1.3.15](https://github.com/gridonic/dastro/compare/v1.3.14...v1.3.15)

- add in memory caching utitilies for usage in global data and error pages

### [1.3.14](https://github.com/gridonic/dastro/compare/v1.3.13...v1.3.14)

- add deploy command

### [1.3.13](https://github.com/gridonic/dastro/compare/v1.3.12...v1.3.13)

- use contentLinkAttrs in RecordLink and update patch to use contentLinkAttrs more
- update rules so it does also handle projects that wrap default structured text

### [1.3.12](https://github.com/gridonic/dastro/compare/v1.3.11...v1.3.12)

- add contentLinkAttrs utility function

### [1.3.11](https://github.com/gridonic/dastro/compare/v1.3.10...v1.3.11)

- extend module data type for cms flexibility

### [1.3.10](https://github.com/gridonic/dastro/compare/v1.3.9...v1.3.10)

- strip stega from record link attrs

### [1.3.9](https://github.com/gridonic/dastro/compare/v1.3.8...v1.3.9)

- Show warnings about stega in attributes in visual editing mode

### [1.3.8](https://github.com/gridonic/dastro/compare/v1.3.7...v1.3.8)

- never require translatedSlug anywhere as field on records anymore
- - **UPDATE**: you should remove `translatedSlug` from your graphql queries for link records (see 1.3.8.patch)

### [1.3.7](https://github.com/gridonic/dastro/compare/v1.3.6...v1.3.7)

- allow a structured data main entity property on page

### [1.3.6](https://github.com/gridonic/dastro/compare/v1.3.5...v1.3.6)

- handle single-element breadcrumb lists gracefully

### [1.3.5](https://github.com/gridonic/dastro/compare/v1.3.4...v1.3.5)

- simplify file diff output and update patch

### [1.3.4](https://github.com/gridonic/dastro/compare/v1.3.3...v1.3.4)

- add breadcrumb list structured data entity
- **UPDATE**: you should add title attributes to parent queries in hierarchical pages according to 1.3.4.patch

### [1.3.3](https://github.com/gridonic/dastro/compare/v1.3.2...v1.3.3)

- add structured data utilities and schema-dts
- add support for type modules

### [1.3.2](https://github.com/gridonic/dastro/compare/v1.3.1...v1.3.2)

- add downloadableAssetUrl helper
- less iframe calls in css var debugger
- update create cli command to set cms base editing url

### [1.3.1](https://github.com/gridonic/dastro/compare/v1.3.0...v1.3.1)

- Improve coloring in debug view

### [1.3.0](https://github.com/gridonic/dastro/compare/v1.2.2...v1.3.0)

- **BREAKING:** Add DATO_CMS_BASE_EDITING_URL to your project and set baseEditingUrl in dastro config
- Adds support for visual editing in datocms via content link
- Upgrade Instructions
  - [Boilerplate Commit](https://github.com/gridonic/astro-boilerplate/commit/e79be9c89f756b48f7e40b3a0284ef2ed22cf045)
  - [Boilerplate Commit Patch](https://github.com/gridonic/astro-boilerplate/commit/e79be9c89f756b48f7e40b3a0284ef2ed22cf045.patch)

### [1.2.2](https://github.com/gridonic/dastro/compare/v1.2.1...v1.2.2)

- fix(seo): use apiLocale and reorder response fields

### [1.2.1](https://github.com/gridonic/dastro/compare/v1.2.0...v1.2.1)

- add dynamic endpoint for seo analysis

### [1.2.0](https://github.com/gridonic/dastro/compare/v1.1.24...v1.2.0)

- Adds lefthook to dastro
- Dependency Updates
- Video Player update
- **BREAKING:** Font Api from Astro has changed and needs to be updated, @see https://github.com/withastro/astro/releases/tag/astro%405.16.14

### [1.1.24](https://github.com/gridonic/dastro/compare/v1.1.23...v1.1.24)

- Add CSS variable sliders to the debug panel.

### [1.1.23](https://github.com/gridonic/dastro/compare/v1.1.22...v1.1.23)

- make preview links for hierarchies with depths more than 2 work

### [1.1.22](https://github.com/gridonic/dastro/compare/v1.1.21...v1.1.22)

- add dastro and astro version to system info
- add partitioned cookie for draft-mode and environment-switch for independent preview

### [1.1.21](https://github.com/gridonic/dastro/compare/v1.1.20...v1.1.21)

- make sure that browser never uses locally cached pages when switching to draft mode

### [1.1.20](https://github.com/gridonic/dastro/compare/v1.1.19...v1.1.20)

- log version infos and show draft mode hint also when debug view not enabled

### [1.1.19](https://github.com/gridonic/dastro/compare/v1.1.18...v1.1.19)

- add query listeners for datocms in draft mode, allows live refresh of page when content changes

### [1.1.18](https://github.com/gridonic/dastro/compare/v1.1.17...v1.1.18)

- fix access and types of netlify in astro locals

### [1.1.17](https://github.com/gridonic/dastro/compare/v1.1.16...v1.1.17)

- add request logger
- update node version
- show astro version in debug

### [1.1.16](https://github.com/gridonic/dastro/compare/v1.1.15...v1.1.16)

- dependency updates

### [1.1.15](https://github.com/gridonic/dastro/compare/v1.1.14...v1.1.15)

- Add sentry dsn to system info endpoint
- Refactor debug panel and make it freely movable

### [1.1.14](https://github.com/gridonic/dastro/compare/v1.1.13...v1.1.14)

- Improve Auto Debug Grid

### [1.1.13](https://github.com/gridonic/dastro/compare/v1.1.12...v1.1.13)

- Lefthook: use npm ci when package lock changed after updating repo locally
- Update cursor rules

### [1.1.12](https://github.com/gridonic/dastro/compare/v1.1.11...v1.1.12)

- Add Lefthook base configuration
- Update error handling in graphql integration
- Video player adds fallback to mux thumbnail

### [1.1.11](https://github.com/gridonic/dastro/compare/v1.1.10...v1.1.11)

- temporary client prerendering fix for chrome bug
- video player fixes and improvements

### [1.1.10](https://github.com/gridonic/dastro/compare/v1.1.9...v1.1.10)

- Allow to customize caching options

### [1.1.9](https://github.com/gridonic/dastro/compare/v1.1.8...v1.1.9)

- fix deleting old backups

### [1.1.8](https://github.com/gridonic/dastro/compare/v1.1.7...v1.1.8)

- add more logging on backup

### [1.1.7](https://github.com/gridonic/dastro/compare/v1.1.6...v1.1.7)

- rename render404Page to renderErrorPage

### [1.1.6](https://github.com/gridonic/dastro/compare/v1.1.5...v1.1.6)

- add 404 render function

### [1.1.5](https://github.com/gridonic/dastro/compare/v1.1.4...v1.1.5)

- add datocms site url to system info

### [1.1.4](https://github.com/gridonic/dastro/compare/v1.1.3...v1.1.4)

- add netlify backup function handler
- add system debug info endpoint

### [1.1.3](https://github.com/gridonic/dastro/compare/v1.1.2...v1.1.3)

- Dependency updates

### [1.1.2](https://github.com/gridonic/dastro/compare/v1.1.1...v1.1.2)

- dato fetch: allow to override excludeInvalid
- update dependencies
- now copies cursor rules defined in dastro to local project after upgrade
- **CHORE** update fetching global navigation to not exclude invalid values

### [1.1.1](https://github.com/gridonic/dastro/compare/v1.1.0...v1.1.1)

- Allow to deactivate ssl in dev mode
- Add .node-version
- Add some chalk to cli

### [1.1.0](https://github.com/gridonic/dastro/compare/v1.0.9...v1.1.0)

- Add lodash and alpine js (alpine must still be activated in projects config)
- For now, always use locales without their variants in urls (that means, only one language variant is allowed for now)
- Update dependencies
- **BREAKING:** You must add the `routingStrategy` variable to your dastro config. set it to `prefix-except-default` to keep the same strategy as before

### [1.0.9](https://github.com/gridonic/dastro/compare/v1.0.8...v1.0.9)

- Add utils, for now a slugify helper
- Init testing using vitest
- Allow to pass any attribute to RecordLink

### [1.0.8](https://github.com/gridonic/dastro/compare/v1.0.7...v1.0.8)

- allow to add all rest parameters to a in record link

### [1.0.7](https://github.com/gridonic/dastro/compare/v1.0.6...v1.0.7)

- remove og:locale insertion
- UPGRADE: you should make sure that in your language switcher, lang and hreflang use normalizeIsoLocale(locale) instead of locale only

### [1.0.6](https://github.com/gridonic/dastro/compare/v1.0.5...v1.0.6)

- Use locale without variants

### [1.0.5](https://github.com/gridonic/dastro/compare/v1.0.4...v1.0.5)

- Allow configuration of multiple graphql projects
- Add new project creation script

### [1.0.4](https://github.com/gridonic/dastro/compare/v1.0.3...v1.0.4)

- Add more information and commands in cli

### [1.0.3](https://github.com/gridonic/dastro/compare/v1.0.2...v1.0.3)

- Add new cli commands
- Allow to pass on props of Datocms Structured Text in DefaultStructuredText

### [1.0.2](https://github.com/gridonic/dastro/compare/v1.0.1...v1.0.2)

- Configure and add commands for local development and release management

### [1.0.1](https://github.com/gridonic/dastro/compare/v1.0.0...v1.0.1)

- Fixes errors due to locales with variants (de-CH) due to hyphen / underscore inconsistencies

### 1.0.0

- Initial version
