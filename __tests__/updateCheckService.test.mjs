import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const {
  compareVersions,
  isNewerVersion,
  formatFileSizeMb,
  parseReleaseNotes,
  extractUpdateFromRelease,
  checkForAppUpdate,
} = await import('../src/services/UpdateCheckService.ts');

describe('UpdateCheckService', () => {
  it('compares semantic versions including beta/alpha prereleases accurately', () => {
    assert.ok(isNewerVersion('2.0.0-beta.2', '2.0.0-beta.1'));
    assert.ok(isNewerVersion('2.0.0-beta.10', '2.0.0-beta.2'));
    assert.ok(isNewerVersion('2.0.0', '2.0.0-beta.2'));
    assert.ok(isNewerVersion('v2.1.0', '2.0.0-beta.2'));
    assert.equal(isNewerVersion('v2.0.0-beta.2', '2.0.0-beta.2'), false);
    assert.equal(isNewerVersion('2.0.0-beta.1', '2.0.0-beta.2'), false);
    assert.equal(compareVersions('v2.0.0', '2.0.0'), 0);
  });

  it('formats APK file sizes in rounded MB', () => {
    assert.equal(formatFileSizeMb(105688448), '101 MB');
    assert.equal(formatFileSizeMb(35651584), '34 MB');
    assert.equal(formatFileSizeMb(0), null);
    assert.equal(formatFileSizeMb(undefined), null);
  });

  it('parses human-written GitHub Release Markdown while stripping Instalación and Full Changelog', () => {
    const body = [
      '## Novedades — SonIA v2.1.0',
      '',
      '### Marca y diseño',
      '- **Splash animado:** nuevo inicio con *SonIA* en movimiento.',
      '- Mejoras en [sonia.bazaes.cl](https://sonia.bazaes.cl).',
      '',
      '### Instalación',
      'Descarga el APK adjunto e instálalo en Android.',
      '',
      '---',
      '**Full Changelog:** https://github.com/nbazaes/asistente-cocina/compare/v2.0.0-beta.2...v2.1.0',
    ].join('\r\n');

    const blocks = parseReleaseNotes(body);

    assert.deepEqual(blocks, [
      { type: 'heading', text: 'Marca y diseño' },
      {
        type: 'bullet',
        runs: [
          { text: 'Splash animado:', bold: true },
          { text: ' nuevo inicio con ' },
          { text: 'SonIA', italic: true },
          { text: ' en movimiento.' },
        ],
      },
      {
        type: 'bullet',
        runs: [{ text: 'Mejoras en sonia.bazaes.cl.' }],
      },
    ]);
  });

  it('preserves concise headings like ## Corrección from short releases', () => {
    const body =
      '## Corrección\r\n\r\n- Corregido flujo de bienvenida\r\n\r\n**Full Changelog**: https://github.com/nbazaes/asistente-cocina/compare/v2.0.0-beta.1...v2.0.0-beta.2';

    const blocks = parseReleaseNotes(body);
    assert.deepEqual(blocks, [
      { type: 'heading', text: 'Corrección' },
      { type: 'bullet', runs: [{ text: 'Corregido flujo de bienvenida' }] },
    ]);
  });

  it('ignores draft releases and extracts APK asset URL for newer published releases', () => {
    const draft = extractUpdateFromRelease(
      {
        tag_name: 'v2.1.0',
        draft: true,
        assets: [
          {
            name: 'asistente-cocina-2.1.0.apk',
            size: 40000000,
            browser_download_url: 'https://example.com/app.apk',
          },
        ],
      },
      '2.0.0-beta.2',
    );
    assert.equal(draft, null);

    const published = extractUpdateFromRelease(
      {
        tag_name: 'v2.1.0',
        draft: false,
        body: '## Mejoras\n- Nuevo splash animado',
        published_at: '2026-12-27T12:00:00Z',
        assets: [
          {
            name: 'asistente-cocina-2.1.0.apk',
            size: 35651584,
            browser_download_url: 'https://github.com/nbazaes/asistente-cocina/releases/download/v2.1.0/asistente-cocina-2.1.0.apk',
          },
        ],
      },
      '2.0.0-beta.2',
    );

    assert.ok(published);
    assert.equal(published.version, '2.1.0');
    assert.equal(published.fileSizeLabel, '34 MB');
    assert.equal(
      published.downloadUrl,
      'https://github.com/nbazaes/asistente-cocina/releases/download/v2.1.0/asistente-cocina-2.1.0.apk',
    );
    assert.equal(published.notes.length, 2);
  });

  it('returns null silently on network failures in background mode and throws natural copy in manual mode', async () => {
    const failingFetch = async () => {
      throw new Error('Network request failed');
    };

    const silentRes = await checkForAppUpdate('2.0.0-beta.2', {
      silent: true,
      fetchFn: failingFetch,
    });
    assert.equal(silentRes, null);

    await assert.rejects(
      () =>
        checkForAppUpdate('2.0.0-beta.2', {
          silent: false,
          fetchFn: failingFetch,
        }),
      /Verifica tu conexión/,
    );
  });
});
