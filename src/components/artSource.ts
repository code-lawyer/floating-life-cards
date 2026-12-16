// Only the downloadable single-file edition embeds the images in the document.
const embedded = globalThis.document?.getElementById('embedded-art')?.textContent;
const images: Record<string, string> = embedded ? JSON.parse(embedded) : {};

export function artSource(src: string): string {
  return images[src] ?? src;
}
