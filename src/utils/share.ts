/**
 * Save a file. On iPhone this opens the Share sheet (choose "Save to Files").
 * Elsewhere it downloads the file. Returns false if the user cancelled.
 */
export async function shareOrDownload(file: File, title: string): Promise<boolean> {
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title });
      return true;
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return false;
    // Fall through to download if sharing failed for another reason.
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
