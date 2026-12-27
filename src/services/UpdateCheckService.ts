export interface InlineRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

export type ReleaseNoteBlock =
  | { type: 'heading'; text: string }
  | { type: 'bullet'; runs: InlineRun[] }
  | { type: 'paragraph'; runs: InlineRun[] };

export interface AppUpdateInfo {
  version: string;
  tagName: string;
  downloadUrl: string;
  fileSizeBytes: number | null;
  fileSizeLabel: string | null;
  notes: ReleaseNoteBlock[];
  publishedAt: string | null;
}

interface GitHubReleaseAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  name?: string;
  body?: string;
  draft?: boolean;
  html_url?: string;
  published_at?: string;
  assets?: GitHubReleaseAsset[];
}

const GITHUB_LATEST_RELEASE_URL =
  'https://api.github.com/repos/nbazaes/asistente-cocina/releases/latest';

export const AUTO_UPDATE_CHECK_INTERVAL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
  prerelease: string[];
}

export function normalizeVersion(raw: string): string {
  return raw.trim().replace(/^[vV]/, '');
}

function parseSemver(raw: string): ParsedSemver | null {
  const cleaned = normalizeVersion(raw);
  const match = cleaned.match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?/);
  if (!match) return null;

  return {
    major: Number.parseInt(match[1], 10),
    minor: Number.parseInt(match[2] ?? '0', 10),
    patch: Number.parseInt(match[3] ?? '0', 10),
    prerelease: match[4] ? match[4].split('.').filter(Boolean) : [],
  };
}

/**
 * Compares two semantic version strings (including prerelease tags like 2.0.0-beta.2).
 * Returns > 0 if `a > b`, < 0 if `a < b`, and 0 if equal.
 */
export function compareVersions(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) {
    return normalizeVersion(a).localeCompare(normalizeVersion(b));
  }

  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;

  const aPre = pa.prerelease;
  const bPre = pb.prerelease;
  if (aPre.length === 0 && bPre.length === 0) return 0;
  // Stable release is newer than a prerelease of the same core version
  if (aPre.length === 0) return 1;
  if (bPre.length === 0) return -1;

  const maxLen = Math.max(aPre.length, bPre.length);
  for (let i = 0; i < maxLen; i += 1) {
    const segA = aPre[i];
    const segB = bPre[i];
    if (segA === undefined) return -1;
    if (segB === undefined) return 1;

    const numA = /^\d+$/.test(segA) ? Number.parseInt(segA, 10) : null;
    const numB = /^\d+$/.test(segB) ? Number.parseInt(segB, 10) : null;
    if (numA !== null && numB !== null) {
      if (numA !== numB) return numA - numB;
    } else if (segA !== segB) {
      return segA.localeCompare(segB);
    }
  }

  return 0;
}

export function isNewerVersion(latestVersion: string, currentVersion: string): boolean {
  return compareVersions(latestVersion, currentVersion) > 0;
}

export function formatFileSizeMb(bytes?: number | null): string | null {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return null;
  const mb = Math.max(1, Math.round(bytes / (1024 * 1024)));
  return `${mb} MB`;
}

function cleanMarkdownText(input: string): string {
  return input
    // Convert markdown links [label](url) to readable label
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
    // Remove inline code backticks while keeping readable content
    .replace(/`([^`]+)`/g, '$1')
    // Strip GitHub auto-generated attribution tails if any
    .replace(/\s+by\s+@[A-Za-z0-9_-]+\s+in\s+https?:\/\/\S+$/i, '')
    .trim();
}

export function parseInlineRuns(raw: string): InlineRun[] {
  const cleaned = cleanMarkdownText(raw);
  const runs: InlineRun[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      runs.push({ text: cleaned.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      runs.push({ text: token.slice(2, -2), bold: true });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      runs.push({ text: token.slice(1, -1), italic: true });
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < cleaned.length) {
    runs.push({ text: cleaned.slice(lastIndex) });
  }

  return runs.filter((r) => r.text.length > 0);
}

function isSkippedSectionHeading(heading: string): boolean {
  const lower = heading.toLowerCase();
  return (
    lower.startsWith('instalaci') ||
    lower.startsWith('installation') ||
    lower.startsWith('descarga')
  );
}

function isRedundantTopHeading(heading: string): boolean {
  const lower = heading.toLowerCase();
  return (
    lower.startsWith("what's changed") ||
    (lower.includes('novedades') && /v?\d+\.\d+/i.test(lower))
  );
}

/**
 * Parses human-written GitHub Release Markdown into clean UI blocks,
 * filtering out redundant installation instructions and Full Changelog footers.
 */
export function parseReleaseNotes(body?: string | null): ReleaseNoteBlock[] {
  if (!body) return [];

  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReleaseNoteBlock[] = [];
  let skippingSection = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) continue;
    if (/^[-*_]{3,}$/.test(line)) continue;
    if (/^\*{0,2}full changelog\*{0,2}\s*:?/i.test(line)) continue;

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      const title = cleanMarkdownText(headingMatch[1].replace(/\*\*/g, ''));
      if (isSkippedSectionHeading(title)) {
        skippingSection = true;
        continue;
      }
      skippingSection = false;
      if (isRedundantTopHeading(title)) {
        continue;
      }
      if (title) {
        blocks.push({ type: 'heading', text: title });
      }
      continue;
    }

    if (skippingSection) continue;

    const bulletMatch = line.match(/^[-*]\s+(.+)$/);
    if (bulletMatch) {
      const runs = parseInlineRuns(bulletMatch[1]);
      if (runs.length > 0) {
        blocks.push({ type: 'bullet', runs });
      }
      continue;
    }

    const runs = parseInlineRuns(line);
    if (runs.length > 0) {
      blocks.push({ type: 'paragraph', runs });
    }
  }

  return blocks;
}

export function extractUpdateFromRelease(
  release: GitHubReleaseResponse,
  currentVersion: string,
): AppUpdateInfo | null {
  if (!release || release.draft || !release.tag_name) {
    return null;
  }

  const latestVersion = normalizeVersion(release.tag_name);
  if (!isNewerVersion(latestVersion, currentVersion)) {
    return null;
  }

  const apkAsset = release.assets?.find(
    (asset) =>
      typeof asset.name === 'string' &&
      asset.name.toLowerCase().endsWith('.apk') &&
      typeof asset.browser_download_url === 'string' &&
      asset.browser_download_url.length > 0,
  );

  const downloadUrl = apkAsset?.browser_download_url || release.html_url || '';
  if (!downloadUrl) {
    return null;
  }

  const fileSizeBytes =
    typeof apkAsset?.size === 'number' && Number.isFinite(apkAsset.size) && apkAsset.size > 0
      ? apkAsset.size
      : null;

  return {
    version: latestVersion,
    tagName: release.tag_name,
    downloadUrl,
    fileSizeBytes,
    fileSizeLabel: formatFileSizeMb(fileSizeBytes),
    notes: parseReleaseNotes(release.body),
    publishedAt: release.published_at ?? null,
  };
}

export interface CheckForUpdateOptions {
  /** When true, swallows network/API failures and returns null. */
  silent?: boolean;
  /** Optional custom fetch implementation (useful in tests). */
  fetchFn?: typeof fetch;
  /** Request timeout in ms (default 8000). */
  timeoutMs?: number;
}

export async function checkForAppUpdate(
  currentVersion: string,
  options: CheckForUpdateOptions = {},
): Promise<AppUpdateInfo | null> {
  const { silent = true, fetchFn = fetch, timeoutMs = 8000 } = options;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchFn(GITHUB_LATEST_RELEASE_URL, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      if (silent) return null;
      throw new Error(
        'No pudimos revisar si hay una nueva versión en este momento. Inténtalo más tarde.',
      );
    }

    const data = (await response.json()) as GitHubReleaseResponse;
    return extractUpdateFromRelease(data, currentVersion);
  } catch (err) {
    if (silent) return null;
    if (err instanceof Error && err.message.startsWith('No pudimos')) {
      throw err;
    }
    throw new Error(
      'No pudimos revisar si hay actualizaciones. Verifica tu conexión e inténtalo de nuevo.',
    );
  } finally {
    clearTimeout(timeout);
  }
}
