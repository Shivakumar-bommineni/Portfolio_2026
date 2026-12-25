/** Hands a text to the browser as a download. */
export default function saveFile(name, parts, type) {
  const url = URL.createObjectURL(new Blob([].concat(parts), { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Today as 2026-01-31, for file names. */
export const fileDate = () => new Date().toLocaleDateString('en-CA');
