import { cliTag } from './brand.js';
import { isSemverGreater, readPackageVersion } from './package-version.js';

const NPM_REGISTRY = 'https://registry.npmjs.org';
const PACKAGE_NAME = '@algotao/uiscope';

export async function fetchNpmLatestVersion(
  packageName = PACKAGE_NAME,
  timeoutMs = 4_000,
): Promise<string | undefined> {
  const encoded = packageName.replace('/', '%2f');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${NPM_REGISTRY}/${encoded}`, {
      signal: controller.signal,
      headers: { accept: 'application/json' },
    });
    if (!res.ok) return undefined;
    const body = (await res.json()) as { 'dist-tags'?: { latest?: string } };
    return body['dist-tags']?.latest;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

export async function printVersionStatus(checkRegistry: boolean): Promise<number> {
  const current = readPackageVersion();
  console.log(`${cliTag('version')} @algotao/uiscope ${current}`);
  if (!checkRegistry) return 0;
  const latest = await fetchNpmLatestVersion();
  if (!latest) {
    console.log(`${cliTag('version')} registry 未响应（可稍后重试）`);
    return 0;
  }
  console.log(`${cliTag('version')} npm latest ${latest}`);
  if (isSemverGreater(latest, current)) {
    console.log(`${cliTag('version')} 有新版本 → npx -y @algotao/uiscope@${latest} install`);
    return 0;
  }
  console.log(`${cliTag('version')} 当前已是最新发行版`);
  return 0;
}

export async function warnIfNewerOnRegistry(scope: string): Promise<void> {
  const current = readPackageVersion();
  const latest = await fetchNpmLatestVersion();
  if (!latest || !isSemverGreater(latest, current)) return;
  console.log(
    `${cliTag(scope)} npm 已有较新版本 ${latest}（当前 CLI ${current}）→ npx -y @algotao/uiscope@${latest} install`,
  );
}