/**
 * Direct in-app Android update downloader & system installer launcher.
 *
 * TODO(play-store): Remove this service, `expo-intent-launcher`, and the
 * `android.permission.REQUEST_INSTALL_PACKAGES` permission in `app.config.js`
 * before publishing SonIA to Google Play Store (Play Store forbids self-updating
 * APK installers and delegates updates to Google Play).
 */
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';

const CACHED_UPDATE_FILENAME = 'sonia-update.apk';
const APK_MIME_TYPE = 'application/vnd.android.package-archive';
const ANDROID_ACTION_VIEW = 'android.intent.action.VIEW';
const FLAG_GRANT_READ_URI_PERMISSION = 1;
const FLAG_ACTIVITY_NEW_TASK = 0x10000000;

export interface UpdateDownloadProgress {
  /** Progress ratio in [0, 1], or null if total size is unknown. */
  progress: number | null;
  bytesWritten: number;
  totalBytes: number | null;
  downloadedMb: number;
  totalMb: number | null;
}

export interface DownloadAndInstallParams {
  downloadUrl: string;
  expectedSizeBytes?: number | null;
  onProgress?: (data: UpdateDownloadProgress) => void;
  signal?: AbortSignal;
}

export interface DownloadedUpdateHandle {
  contentUri: string;
  fileUri: string;
}

/**
 * Returns true when running as a standalone / dev-client Android build
 * (outside Expo Go, iOS, and Web) where direct Android package install is supported.
 */
export function canInstallUpdatesInApp(): boolean {
  if (Platform.OS !== 'android') return false;
  return Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
}

export function isDownloadAbortError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name?: unknown }).name) : '';
  const message = 'message' in err ? String((err as { message?: unknown }).message) : '';
  return name === 'AbortError' || /abort|cancel/i.test(message);
}

function getCachedUpdateFile(): File {
  return new File(Paths.cache, CACHED_UPDATE_FILENAME);
}

export function cleanupCachedUpdateFile(): void {
  try {
    const file = getCachedUpdateFile();
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Non-critical cache cleanup failure
  }
}

export async function openSystemInstaller(contentUri: string): Promise<void> {
  await IntentLauncher.startActivityAsync(ANDROID_ACTION_VIEW, {
    data: contentUri,
    flags: FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK,
    type: APK_MIME_TYPE,
  });
}

export async function downloadAndLaunchUpdateInstaller({
  downloadUrl,
  expectedSizeBytes = null,
  onProgress,
  signal,
}: DownloadAndInstallParams): Promise<DownloadedUpdateHandle> {
  const targetFile = getCachedUpdateFile();

  try {
    const downloaded = await File.downloadFileAsync(downloadUrl, targetFile, {
      idempotent: true,
      signal,
      onProgress: ({ bytesWritten, totalBytes }) => {
        const effectiveTotal =
          totalBytes > 0
            ? totalBytes
            : expectedSizeBytes && expectedSizeBytes > 0
              ? expectedSizeBytes
              : null;

        const progress =
          effectiveTotal !== null
            ? Math.max(0, Math.min(1, bytesWritten / effectiveTotal))
            : null;

        onProgress?.({
          progress,
          bytesWritten,
          totalBytes: effectiveTotal,
          downloadedMb: bytesWritten / (1024 * 1024),
          totalMb: effectiveTotal !== null ? effectiveTotal / (1024 * 1024) : null,
        });
      },
    });

    const contentUri = downloaded.contentUri;
    await openSystemInstaller(contentUri);

    return {
      contentUri,
      fileUri: downloaded.uri,
    };
  } catch (err) {
    if (isDownloadAbortError(err)) {
      cleanupCachedUpdateFile();
    }
    throw err;
  }
}
