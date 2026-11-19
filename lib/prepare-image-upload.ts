const MAX_UPLOAD_REQUEST_SIZE = 3.5 * 1024 * 1024;
const MAX_UPLOAD_DIMENSION = 2000;

export async function prepareImageForUpload(file: File): Promise<File> {
  if (file.size <= MAX_UPLOAD_REQUEST_SIZE) return file;

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Could not read the selected image"));
      element.src = objectUrl;
    });

    const scale = Math.min(1, MAX_UPLOAD_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare the selected image");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    let quality = 0.82;
    let blob: Blob | null = null;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", quality)
      );
      if (blob && blob.size <= MAX_UPLOAD_REQUEST_SIZE) break;
      quality -= 0.12;
    }

    if (!blob || blob.size > MAX_UPLOAD_REQUEST_SIZE) {
      throw new Error("The selected image is too large to upload. Choose a smaller image.");
    }
    return new File([blob], `${file.name.replace(/\.[^/.]+$/, "")}.webp`, {
      type: "image/webp",
      lastModified: file.lastModified,
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
