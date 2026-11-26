const size = 800;
const padding = 64;
const backgrounds = ['#e8edf5', '#f3e8e7', '#e5eee7', '#eee9f5', '#f3eddf', '#e3edef'];
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

function wrapTitle(context, title) {
  const lines = [];
  let line = '';

  for (const word of title.split(' ')) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width <= size - padding * 2) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    // Split long words without breaking emoji or combining characters.
    for (const { segment } of segmenter.segment(word)) {
      if (line && context.measureText(line + segment).width > size - padding * 2) {
        lines.push(line);
        line = '';
      }
      line += segment;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function generateProductImage(name) {
  const title = name.trim().replace(/\s+/gu, ' ');
  if (!title) throw new Error('Enter the product name before generating an image.');
  if (title.length > 180) throw new Error('Use a product name of up to 180 characters.');

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Image generation is unavailable. Please upload a photo.');

  // Keep the flat pastel background and centered title used by catalog images.
  const colorIndex = Array.from(title).reduce((hash, char) => (hash * 31 + char.codePointAt(0)) >>> 0, 0);
  context.fillStyle = backgrounds[colorIndex % backgrounds.length];
  context.fillRect(0, 0, size, size);
  context.fillStyle = '#30343b';
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  let fontSize = 40;
  let lines;
  while (true) {
    context.font = `600 ${fontSize}px Arial, sans-serif`;
    lines = wrapTitle(context, title);
    if (lines.length * fontSize * 1.35 <= size - padding * 2 || fontSize === 20) break;
    fontSize -= 2;
  }

  const lineHeight = fontSize * 1.35;
  const firstLine = (size - (lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, index) => context.fillText(line, size / 2, firstLine + index * lineHeight, size - padding * 2));

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not generate an image. Please try again or upload a photo.');
  return new File([blob], 'product-cover.png', { type: 'image/png' });
}

export async function ensureProductImage(values) {
  if (values.images?.length) return values;
  const file = await generateProductImage(values.name);
  return { ...values, images: [{ file }] };
}
