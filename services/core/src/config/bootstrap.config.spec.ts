import { resolveCorsOrigin, resolveListenPort } from './bootstrap.config';

describe('bootstrap.config (AUD-001)', () => {
  it('returns explicit allowlist when origins are configured', () => {
    expect(resolveCorsOrigin(['https://timmbr.com'], 'prod')).toEqual(['https://timmbr.com']);
  });

  it('fails closed in production when CORS origin allowlist is empty', () => {
    expect(() => resolveCorsOrigin([], 'prod')).toThrow(/CORS origin allowlist is empty/);
  });

  it('returns false (never wildcard *) when allowlist is empty in non-prod', () => {
    expect(resolveCorsOrigin([], 'dev')).toBe(false);
    expect(resolveCorsOrigin([], 'test')).toBe(false);
  });

  it('defaults listen port to 8000 (avoiding Forge port 8001 collision)', () => {
    expect(resolveListenPort(undefined)).toBe(8000);
    expect(resolveListenPort(9000)).toBe(9000);
  });
});
