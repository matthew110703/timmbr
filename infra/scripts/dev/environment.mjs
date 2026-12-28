import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { APP_REGISTRY } from './registry.mjs';

const BLOCKED_STAGING_HOSTS = new Set([
  'api.timmbr.com',
  'timmbr.com',
  'www.timmbr.com',
  'console.timmbr.com',
]);

const SECRET_KEY_PATTERN = /(SECRET|TOKEN|PASSWORD|KEY|COOKIE|PRIVATE|AUTH)/i;

/**
 * Parses CLI arguments cleanly across both `pnpm dev:app --mode=local`
 * and `pnpm dev:app -- --mode=local`.
 */
export function parseCliArgs(argv) {
  const args = argv.filter((token) => token !== '--');
  const parsed = {
    app: null,
    mode: null,
    apiUrl: null,
    noPrompt: false,
    dryRun: false,
    skipDeps: false,
    doctor: false,
    help: false,
    unknownFlags: [],
  };

  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (token === '-h' || token === '--help') {
      parsed.help = true;
    } else if (token === '--no-prompt') {
      parsed.noPrompt = true;
    } else if (token === '--dry-run') {
      parsed.dryRun = true;
    } else if (token === '--skip-deps') {
      parsed.skipDeps = true;
    } else if (token === '--doctor') {
      parsed.doctor = true;
    } else if (token.startsWith('--mode=')) {
      parsed.mode = token.slice('--mode='.length).trim().toLowerCase();
    } else if (token === '--mode') {
      const next = args[i + 1];
      if (!next || next.startsWith('-')) {
        throw new Error('Missing value for --mode. Expected "local" or "staging".');
      }
      parsed.mode = next.trim().toLowerCase();
      i += 1;
    } else if (token.startsWith('--api-url=')) {
      parsed.apiUrl = token.slice('--api-url='.length).trim();
    } else if (token === '--api-url') {
      const next = args[i + 1];
      if (!next || next.startsWith('-')) {
        throw new Error('Missing value for --api-url.');
      }
      parsed.apiUrl = next.trim();
      i += 1;
    } else if (token.startsWith('-')) {
      parsed.unknownFlags.push(token);
    } else if (!parsed.app) {
      parsed.app = token.trim().toLowerCase();
    } else {
      parsed.unknownFlags.push(token);
    }
  }

  if (parsed.unknownFlags.length > 0) {
    throw new Error(`Unknown argument(s): ${parsed.unknownFlags.join(', ')}. Run with --help.`);
  }

  if (parsed.mode && parsed.mode !== 'local' && parsed.mode !== 'staging') {
    throw new Error(`Invalid --mode "${parsed.mode}". Expected "local" or "staging".`);
  }

  return parsed;
}

/**
 * Validates an API URL for local or staging mode.
 * Blocks production domains in staging mode to prevent accidental production writes.
 */
export function validateApiUrl(rawUrl, mode) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    throw new Error(`Missing API URL for ${mode} mode.`);
  }
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid API URL "${rawUrl}". Must be a valid http(s) URL.`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported protocol "${parsed.protocol}" in "${rawUrl}". Use http or https.`);
  }
  const hostname = parsed.hostname.toLowerCase();
  if (mode === 'staging') {
    if (BLOCKED_STAGING_HOSTS.has(hostname)) {
      throw new Error(
        `Refusing to use production host "${hostname}" in staging mode. Point staging mode at a staging API URL (e.g. https://staging-api.timmbr.com).`,
      );
    }
  }
  return parsed.toString().replace(/\/$/, '');
}

/**
 * Returns a redacted copy of an env map safe for console display.
 */
export function redactEnvForDisplay(envMap) {
  const safe = {};
  for (const [key, value] of Object.entries(envMap || {})) {
    if (value === undefined) continue;
    safe[key] = SECRET_KEY_PATTERN.test(key) ? '[REDACTED]' : String(value);
  }
  return safe;
}

function readJsonProfile(filePath, label) {
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf8');
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('root must be a JSON object');
    }
    return parsed;
  } catch (err) {
    throw new Error(`Invalid JSON in ${label} (${filePath}): ${err.message}`);
  }
}

/**
 * Detects non-loopback IPv4 LAN addresses for physical mobile device testing.
 */
export function getLocalLanIpv4Addresses(interfaces = os.networkInterfaces()) {
  const results = [];
  for (const [name, addrs] of Object.entries(interfaces || {})) {
    for (const entry of addrs || []) {
      const isV4 = entry.family === 'IPv4' || entry.family === 4;
      if (!isV4 || entry.internal) continue;
      results.push({ interface: name, address: entry.address });
    }
  }
  return results;
}

function normalizeCompanionApiUrl(baseUrl) {
  const trimmed = baseUrl.replace(/\/$/, '');
  return trimmed.endsWith('/api/v1') ? trimmed : `${trimmed}/api/v1`;
}

/**
 * Resolves the child-process environment overlay for the requested app and mode
 * without mutating any `.env` or tracked files.
 */
export function resolveAppEnvironment({
  rootDir,
  appKey,
  mode,
  apiUrlOverride = null,
  baseEnv = process.env,
}) {
  const target = APP_REGISTRY[appKey];
  if (!target) {
    throw new Error(`Unknown target "${appKey}".`);
  }

  const profilesDir = path.join(rootDir, 'infra', 'dev', 'profiles');
  const examplePath = path.join(profilesDir, `${mode}.example.json`);
  const localOverridePath = path.join(profilesDir, `${mode}.local.json`);

  const exampleProfile = readJsonProfile(examplePath, `${mode}.example.json`) || {};
  const localProfile = readJsonProfile(localOverridePath, `${mode}.local.json`);

  // Strictly separate local and staging profiles: refuse a mislabeled local override file.
  if (localProfile && localProfile.mode && localProfile.mode !== mode) {
    throw new Error(
      `Profile mismatch in ${path.relative(rootDir, localOverridePath)}: file declares mode "${localProfile.mode}", expected "${mode}". Keep local and staging profiles separate.`,
    );
  }

  const profile = { ...exampleProfile, ...(localProfile || {}) };
  const childEnv = { ...baseEnv };
  const envOverrides = {};
  const warnings = [];
  const resolvedUrls = {};

  if (mode === 'local') {
    const coreUrl = validateApiUrl(
      apiUrlOverride || profile.coreApiUrl || 'http://localhost:8000',
      'local',
    );
    resolvedUrls.app = target.url;
    if (appKey === 'storefront' || appKey === 'console' || appKey === 'companion') {
      resolvedUrls.api = appKey === 'companion' ? normalizeCompanionApiUrl(coreUrl) : coreUrl;
    }

    if (apiUrlOverride) {
      if (appKey === 'storefront') {
        envOverrides.NEXT_PUBLIC_API_URL = coreUrl;
        envOverrides.CORE_API_URL = coreUrl;
      } else if (appKey === 'console') {
        envOverrides.NEXT_PUBLIC_API_URL = coreUrl;
        envOverrides.CORE_API_URL = coreUrl;
      } else if (appKey === 'companion') {
        envOverrides.EXPO_PUBLIC_APP_ENV = 'development';
        envOverrides.EXPO_PUBLIC_API_URL = normalizeCompanionApiUrl(coreUrl);
      }
    }

    if (target.envFile && !fs.existsSync(path.join(rootDir, target.envFile))) {
      warnings.push(
        `Missing ${target.envFile}. Copy from ${target.envExample} if startup validation requires local env values.`,
      );
    }

    if (appKey === 'companion') {
      const lanAddrs = getLocalLanIpv4Addresses();
      if (lanAddrs.length > 0) {
        resolvedUrls.lanApiHint = `http://${lanAddrs[0].address}:8000/api/v1`;
      }
    }

    Object.assign(childEnv, envOverrides);
    return {
      childEnv,
      envOverrides,
      safeEnvOverrides: redactEnvForDisplay(envOverrides),
      resolvedUrls,
      warnings,
      profileSource: localProfile ? `${mode}.local.json` : `${mode}.example.json`,
    };
  }

  // --- STAGING MODE ---
  const stagingCoreUrl = validateApiUrl(
    apiUrlOverride || profile.coreApiUrl || 'https://staging-api.timmbr.com',
    'staging',
  );
  resolvedUrls.app = target.url;

  if (appKey === 'storefront') {
    // Strict Storefront Staging Mode contract: require gitignored staging.local.json + valid coreInternalKey.
    if (!localProfile) {
      throw new Error(
        [
          'Missing required staging profile: infra/dev/profiles/staging.local.json',
          'Storefront BFF requires a valid CORE_INTERNAL_KEY (min 32 chars) matching staging Core.',
          'Setup steps:',
          '  1. Copy infra/dev/profiles/staging.example.json -> infra/dev/profiles/staging.local.json',
          '  2. Set "coreInternalKey" to your staging CORE_INTERNAL_KEY (min 32 chars).',
          '  3. Re-run: pnpm dev:storefront --mode=staging',
          '(infra/dev/profiles/staging.local.json is gitignored and never logged.)',
        ].join('\n'),
      );
    }

    const internalKey =
      typeof localProfile.coreInternalKey === 'string' ? localProfile.coreInternalKey.trim() : '';
    if (internalKey.length < 32) {
      throw new Error(
        [
          'Invalid "coreInternalKey" in infra/dev/profiles/staging.local.json.',
          'Storefront requires a non-empty CORE_INTERNAL_KEY of at least 32 characters.',
          'Update infra/dev/profiles/staging.local.json with the staging CORE_INTERNAL_KEY and retry.',
        ].join('\n'),
      );
    }

    envOverrides.NEXT_PUBLIC_API_URL = stagingCoreUrl;
    envOverrides.CORE_API_URL = stagingCoreUrl;
    envOverrides.CORE_INTERNAL_KEY = internalKey;
    envOverrides.STOREFRONT_URL = profile.storefrontUrl || 'http://localhost:3000';
    envOverrides.NEXT_PUBLIC_DOMAIN = profile.storefrontDomain || 'localhost:3000';
    resolvedUrls.api = stagingCoreUrl;
  } else if (appKey === 'console') {
    envOverrides.NEXT_PUBLIC_API_URL = stagingCoreUrl;
    envOverrides.CORE_API_URL = stagingCoreUrl;
    resolvedUrls.api = stagingCoreUrl;
  } else if (appKey === 'companion') {
    const companionStagingUrl = validateApiUrl(
      apiUrlOverride
        ? normalizeCompanionApiUrl(apiUrlOverride)
        : profile.companionApiUrl || normalizeCompanionApiUrl(stagingCoreUrl),
      'staging',
    );
    envOverrides.APP_ENV = 'preview';
    envOverrides.EXPO_PUBLIC_APP_ENV = 'preview';
    envOverrides.EXPO_PUBLIC_API_URL = companionStagingUrl;
    resolvedUrls.api = companionStagingUrl;
  }

  Object.assign(childEnv, envOverrides);
  return {
    childEnv,
    envOverrides,
    safeEnvOverrides: redactEnvForDisplay(envOverrides),
    resolvedUrls,
    warnings,
    profileSource: localProfile ? 'staging.local.json' : 'staging.example.json',
  };
}
