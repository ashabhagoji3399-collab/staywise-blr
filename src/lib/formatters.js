export function formatINR(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatRelativeDate(isoString) {
  if (!isoString) return 'Recently';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Recently';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Inline SVG placeholder so cards never show broken image icons offline
export const FALLBACK_PROPERTY_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
  <rect width="800" height="500" fill="#E8DFCE"/>
  <rect x="60" y="60" width="680" height="380" rx="24" fill="#FAF7F0" stroke="#143628" stroke-opacity="0.15" stroke-width="2"/>
  <path d="M260 285 L400 185 L540 285 V365 H260 Z" fill="#143628" fill-opacity="0.12" stroke="#143628" stroke-width="4" stroke-linejoin="round"/>
  <rect x="372" y="295" width="56" height="70" rx="4" fill="#143628" fill-opacity="0.25"/>
  <text x="400" y="405" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="600" fill="#143628">StayWise BLR</text>
</svg>
`);

export async function compressImageToDataUrl(file, maxWidth = 1000, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file format.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
