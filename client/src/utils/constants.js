export const STYLES = ['Digital art', 'Watercolor', 'Oil painting', 'Anime', 'Pixel art', '3D render', 'Sketch', 'Cinematic'];
export const CATEGORIES = ['Illustration', 'Concept art', 'Portrait', 'Landscape', 'Abstract', 'Fantasy', 'Sci-fi', 'Pixel art', 'Other'];
export const RATIOS = [
  { value: '1:1', label: 'Square 1:1' },
  { value: '3:2', label: 'Landscape 3:2' },
  { value: '2:3', label: 'Portrait 2:3' },
];
export const REPORT_REASONS = ['inappropriate', 'copyright', 'spam', 'other'];

export const formatDate = (d) => new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

export async function downloadImage(url, name) {
  try {
    const blob = await (await fetch(url)).blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  } catch {
    window.open(url, '_blank', 'noopener'); // fall back to opening the image
  }
}
