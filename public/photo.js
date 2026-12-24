// Shrink a chosen photo before storing it. Redrawing it on a canvas writes a
// new JPEG, which leaves out the original's metadata, including location.
const MAX_SIDE = 1600;

self.shrinkPhoto = async (file) => {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    if (!blob) throw new Error('Could not convert the photo');
    // Stored as bytes, which older iOS versions handled more reliably than Blobs.
    return { type: blob.type, bytes: await blob.arrayBuffer() };
  } finally {
    URL.revokeObjectURL(url);
  }
};
