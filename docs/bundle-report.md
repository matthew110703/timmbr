# timmbr-ds Bundle Report

Generated: 2026-10-15 · 8 packages · ES modules only · unminified builds

---

## Size Overview (JS only, unminified)

| Package          | JS Size  | Files |
| ---------------- | -------- | ----- |
| @timmbr/ui       | ~1.07 MB | 917   |
| @timmbr/auth     | 30.3 kB  | 30    |
| @timmbr/utils    | 16.2 kB  | 23    |
| @timmbr/motion   | 12.8 kB  | 49    |
| @timmbr/payments | 12.8 kB  | 24    |
| @timmbr/hooks    | 10.1 kB  | 21    |
| @timmbr/icons    | 7.6 kB   | 19    |
| @timmbr/theme    | 6.2 kB   | 8     |

---

## Package Details

### @timmbr/ui — v1.11.0 · ~1.07 MB · 917 files

| Property         | Value                                                               |
| ---------------- | ------------------------------------------------------------------- |
| Format           | ES module only                                                      |
| preserveModules  | true                                                                |
| minify           | false (explicit)                                                    |
| sideEffects      | `false` ✓                                                           |
| Entries          | 1 (all modules preserved)                                           |
| Externals        | react, @radix-ui/_, motion, cva, input-otp, @timmbr/_               |
| Directive plugin | rollup-preserve-directives ✓                                        |
| Largest files    | NavHeader (24.6 kB), NavSearchPanel (13.3 kB), NavActions (12.1 kB) |
| peer: next       | optional ✓                                                          |

**Notes:**

- `preserveModules` is the right call for Next.js App Router — per-file `'use client'` directives are preserved and consumers get true component-level tree-shaking.
- NavHeader is the largest component at 24.6 kB. Consider splitting `NavSearchPanel` and `NavActions` behind `dynamic()` in consuming apps if initial load matters.
- No CJS fallback. Requires a bundler that handles ESM (Next.js 13+, Vite). Jest/Vitest need `transformIgnorePatterns` or an ESM preset.

---

### @timmbr/auth — v1.2.1 · 30.3 kB JS · 30 files

| Property          | Value                           |
| ----------------- | ------------------------------- |
| Format            | ES module only                  |
| minify            | false (explicit)                |
| sideEffects       | `false` ✓                       |
| Entries           | index + contract (2)            |
| index.js          | 28.5 kB · `'use client'` banner |
| contract/index.js | 1.9 kB · no banner (SSR-safe)   |

**Notes:**

- `contract/` split is well-designed — server code can import `@timmbr/auth/contract` without pulling in the React tree or `'use client'` boundary.
- ⚠️ `@timmbr/ui` is listed as a production dependency, not a peer. Every consumer of `@timmbr/auth` inherits the full UI package in their lock file even if they only need auth logic.

---

### @timmbr/payments — v1.0.0 · 12.8 kB JS · 24 files

| Property          | Value                           |
| ----------------- | ------------------------------- |
| Format            | ES module only                  |
| minify            | false (explicit)                |
| sideEffects       | `false` ✓                       |
| Entries           | index + contract (2)            |
| index.js          | 12.1 kB · `'use client'` banner |
| contract/index.js | 0.7 kB · no banner (SSR-safe)   |

**Notes:**

- Same `index + contract` split pattern as auth. Clean shape for a Next.js fullstack package.
- Razorpay types live only in `dist/razorpay/*.d.ts` with no sub-path export. Add a `"./razorpay"` export entry if consumers need Razorpay typings directly.

---

### @timmbr/motion — v1.2.4 · 12.8 kB JS · 49 files

| Property                    | Value                                                           |
| --------------------------- | --------------------------------------------------------------- |
| Format                      | ES module only                                                  |
| minify                      | default (not set)                                               |
| sideEffects                 | **missing**                                                     |
| Root JS                     | 12.8 kB                                                         |
| Sub-entries in package.json | 6 (./transitions, ./variants, ./presence, ./gestures, ./layout) |
| Sub-entry JS files in dist  | **MISSING — only .d.ts exist**                                  |
| Externals                   | motion, motion/react ✓                                          |

**Issues:**

- 🔴 **Sub-path JS files are missing from dist.** `package.json` exports declare `./transitions`, `./variants`, `./presence`, `./gestures`, `./layout` pointing to JS files, but only `.d.ts` files exist in those sub-directories. Consumers importing `@timmbr/motion/variants` will get a module-not-found error at runtime. Either build each sub-entry as its own Vite entry point, or remove the sub-path export map and rely on tree-shaking from the root `index.js`.
- ⚠️ Missing `sideEffects: false`.

---

### @timmbr/icons — v1.6.0 · 7.6 kB JS · 19 files

| Property     | Value                 |
| ------------ | --------------------- |
| Format       | ES module only        |
| minify       | default (not set)     |
| sideEffects  | **missing**           |
| Root JS      | 7.6 kB                |
| lucide-react | externalized ✓        |
| Icon count   | ~80 Lucide + 6 custom |

**Issues:**

- ⚠️ Missing `sideEffects: false`. Without it, bundlers can't tree-shake unused icons — any import may pull in the full 7.6 kB bundle.
- ℹ️ The icon list is a curated subset of Lucide (~80 of 1500+). Keep the allowlist in sync with actual DS usage to prevent build-time "X not exported" errors (this caused a Storybook build failure today).

---

### @timmbr/hooks — v1.1.0 · 10.1 kB JS · 21 files

| Property              | Value                     |
| --------------------- | ------------------------- |
| Format                | ES module only            |
| minify                | default (not set)         |
| sideEffects           | **missing**               |
| Root JS               | 10.1 kB                   |
| `'use client'` banner | entire bundle (too broad) |
| Production deps       | none ✓                    |

**Issues:**

- ⚠️ `'use client'` banner on the entire bundle is too broad. Hooks like `useDebouncedCallback` are pure utilities that don't use browser APIs and could be called from Server Components — but the banner marks the whole package as client-only. Only hooks that use `window`, `addEventListener`, or React state/effects actually need the directive. Consider `preserveModules: true` for per-file banners, or split into `./client` and `./shared` sub-entries.
- ⚠️ Missing `sideEffects: false`.

---

### @timmbr/utils — v1.6.0 · 16.2 kB JS · 23 files

| Property              | Value                                      |
| --------------------- | ------------------------------------------ |
| Format                | ES module only                             |
| preserveModules       | false (explicit)                           |
| minify                | default (not set)                          |
| sideEffects           | **missing**                                |
| Root JS               | 16.2 kB                                    |
| Externals             | clsx, tailwind-merge, jwt-decode, next/* ✓ |
| `'use client'` banner | none ✓                                     |
| React dep             | none (framework-neutral) ✓                 |

**Issues:**

- ⚠️ Missing `sideEffects: false`.
- ℹ️ Single bundle mixes browser utilities (`cn`, formatters) with Node-compatible API helpers. A `"./api"` sub-entry would keep the `next/headers` import out of pure browser bundles.

---

### @timmbr/theme — v1.3.0 · 6.2 kB JS · 8 files

| Property             | Value                          |
| -------------------- | ------------------------------ |
| Format               | ES module only                 |
| minify               | default (not set)              |
| sideEffects          | **missing (needs array form)** |
| index.js             | 99 B (trivial re-export)       |
| preset.js            | 6.1 kB (Tailwind preset)       |
| tokens.d.ts          | 8.6 kB (type definitions)      |
| CSS entry            | served from `src/theme.css` ✓  |
| Externals configured | none                           |

**Issues:**

- ⚠️ No externals configured in `vite.config.ts`. If a devDependency is accidentally imported in source, it would be bundled inline. Low risk now (no prod deps) but worth adding an explicit guard.
- ⚠️ `sideEffects` should be `["./src/theme.css"]` (array listing the CSS file as a side effect), not `false` — the CSS is a genuine side effect that must not be dropped.
- ✅ CSS served directly from `src/theme.css` is correct — Tailwind v4 CSS should be processed by the consumer's own pipeline, not pre-processed in the package.

---

## Cross-Package Matrix

| Package          | Version | JS Size  | preserveModules | minify:false | sideEffects    | Critical issue                 |
| ---------------- | ------- | -------- | --------------- | ------------ | -------------- | ------------------------------ |
| @timmbr/ui       | 1.11.0  | ~1.07 MB | ✅ yes          | ✅ yes       | ✅ false       | —                              |
| @timmbr/auth     | 1.2.1   | 30.3 kB  | —               | ✅ yes       | ✅ false       | @timmbr/ui as prod dep         |
| @timmbr/payments | 1.0.0   | 12.8 kB  | —               | ✅ yes       | ✅ false       | —                              |
| @timmbr/motion   | 1.2.4   | 12.8 kB  | —               | —            | ⚠️ missing     | **sub-entry JS files missing** |
| @timmbr/icons    | 1.6.0   | 7.6 kB   | —               | —            | ⚠️ missing     | icon set not exhaustive        |
| @timmbr/hooks    | 1.1.0   | 10.1 kB  | —               | —            | ⚠️ missing     | 'use client' blocks RSC use    |
| @timmbr/utils    | 1.6.0   | 16.2 kB  | explicit:false  | —            | ⚠️ missing     | —                              |
| @timmbr/theme    | 1.3.0   | 6.2 kB   | —               | —            | ⚠️ needs array | no externals guard             |

All packages: **ES module only, no CJS fallback.**

---

## Recommended Fixes — Priority Order

### 🔴 Blocking

1. **@timmbr/motion sub-entry JS files missing.** Build `./transitions`, `./variants`, `./presence`, `./gestures`, `./layout` as separate Vite entry points, or remove the sub-path entries from `package.json` exports entirely and let consumers tree-shake from the root index.

### 🟡 High

2. **Add `sideEffects: false`** to `@timmbr/hooks`, `@timmbr/icons`, `@timmbr/motion`, `@timmbr/utils`. Change `@timmbr/theme` to `"sideEffects": ["./src/theme.css"]`.

### 🟡 Medium

3. **@timmbr/hooks `'use client'` banner is too broad.** Use `preserveModules: true` for per-file banners, or add a `"./shared"` sub-entry for server-safe hooks.

4. **@timmbr/auth depends on `@timmbr/ui` as a production dep.** Move to `peerDependencies` to avoid force-installing the full UI tree for auth-only consumers.

### 🔵 Low

5. **@timmbr/utils `./api` sub-entry.** Keeps `next/headers` import out of pure browser bundles.

6. **@timmbr/theme missing externals config.** Add explicit `rollupOptions.external` in `vite.config.ts` as a guard against accidental dep inlining.

7. **@timmbr/icons icon allowlist.** Generate the icon export list from a centralized allowlist file to prevent import errors in consuming projects.
