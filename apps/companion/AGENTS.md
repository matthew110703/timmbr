# Staff Companion Agent Instructions (`@timmbr/companion`)

Read alongside root `AGENTS.md` when touching `apps/companion/**` or `packages/design-system/native-ui/**`.

- **Strict Native Boundary (`platform:native`):** May depend ONLY on `platform:native` (`@timmbr/native-ui`) and `platform:universal` (`@timmbr/icons`, `@timmbr/theme`, `@timmbr/utils`). Never import web-only packages (`@timmbr/ui`, `@timmbr/motion`, `@timmbr/hooks`, `@timmbr/auth`).
- **Env & Networking:** Validated in `apps/companion/src/config/env.ts` (**Zod v3**). Expo only inlines `EXPO_PUBLIC_*` variables accessed via literal dot notation (`process.env.EXPO_PUBLIC_*`). In development, `resolveDevApiUrl()` rewrites loopback/private hosts to the runtime Metro LAN host for physical devices; Android emulator uses `apps/companion/scripts/run-android.mjs` (`adb reverse` ports `8000` & `8025` + Windows `MAX_PATH` CMake fix).
- **Dev & Builds:** Start via `pnpm dev:companion --mode=local|staging`. Always run `eas build` from `apps/companion` (`apps/companion/eas.json`). Note: `@timmbr/native-storybook` (`:6007`) is a web preview, not a substitute for on-device React Native verification.
- **Verification:** `pnpm exec nx run-many -t lint typecheck test --projects=@timmbr/companion`.
