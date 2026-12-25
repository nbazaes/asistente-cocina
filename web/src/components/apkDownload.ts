interface GitHubAsset {
  readonly name?: string;
  readonly browser_download_url?: string;
}

interface GitHubRelease {
  readonly assets?: readonly GitHubAsset[];
}

const LATEST_RELEASE_API = 'https://api.github.com/repos/nbazaes/asistente-cocina/releases/latest';

export function initApkDownloadLinks(): void {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-apk-download]'));
  if (links.length === 0) return;

  fetch(LATEST_RELEASE_API, {
    headers: { Accept: 'application/vnd.github+json' },
  })
    .then((res) => (res.ok ? (res.json() as Promise<GitHubRelease>) : null))
    .then((release) => {
      const apk = release?.assets?.find(
        (asset) => typeof asset.name === 'string' && asset.name.endsWith('.apk') && asset.browser_download_url,
      );
      if (!apk?.browser_download_url || !apk.name) return;
      for (const link of links) {
        link.href = apk.browser_download_url;
        link.setAttribute('download', apk.name);
      }
    })
    .catch(() => {
      // Keeps fallback link to GitHub Releases latest page
    });
}
