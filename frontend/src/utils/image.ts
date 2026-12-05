/**
 * Helper to safely format base64 image source strings.
 * Ensures data:image/jpeg;base64, prefix is never duplicated or missing.
 */
export function formatImageSrc(b64?: string | null): string {
  if (!b64 || typeof b64 !== 'string') return '';
  const trimmed = b64.trim();
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  return `data:image/jpeg;base64,${trimmed}`;
}

