/**
 * Utility to delete hosted images from ImgBB programmatically.
 * ImgBB doesn't have an official API endpoint for deletion, but we can call their
 * internal JSON endpoint (https://ibb.co/json) with the image ID and hash.
 */
export async function deleteFromImgbb(deleteUrl: string): Promise<boolean> {
  if (!deleteUrl) return false;

  try {
    // Standard split of URL path components
    const parts = deleteUrl.split("/").filter(Boolean);
    let imageId = "";
    let imageHash = "";

    // 1. Check if delete URL contains '/delete/' e.g. https://imgbb.com/image/5jKj6XV/delete/ffd8ef0b1c803f02443553535cf4a5f4
    const deleteIdx = parts.indexOf("delete");
    if (deleteIdx !== -1 && deleteIdx > 0 && deleteIdx < parts.length - 1) {
      imageId = parts[deleteIdx - 1];
      imageHash = parts[deleteIdx + 1];
    } else {
      // 2. Otherwise detect standard short format: https://ibb.co/5jKj6XV/ffd8ef0b1c803f02443553535cf4a5f4
      // Search for a 32-character hex md5 hash preceded by a 5-10 character ID
      for (let i = 0; i < parts.length - 1; i++) {
        const part = parts[i];
        const nextPart = parts[i + 1];
        if (part.length >= 5 && part.length <= 10 && nextPart.length === 32) {
          imageId = part;
          imageHash = nextPart;
          break;
        }
      }
    }

    console.log(`[ImgBB Delete] parsed imageId: "${imageId}", imageHash: "${imageHash}" from URL: "${deleteUrl}"`);

    if (imageId && imageHash) {
      const formData = new FormData();
      formData.append("action", "delete");
      formData.append("delete", "image");
      formData.append("from", "resource");
      formData.append("deleting[id]", imageId);
      formData.append("deleting[hash]", imageHash);

      const res = await fetch("https://imgbb.com/json", {
        method: "POST",
        body: formData,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
      });

      if (res.ok) {
        const json = await res.json();
        console.log("[ImgBB Delete] API response JSON:", json);
        return json.status_code === 200 || json.success?.code === 200 || json.success === true;
      } else {
        console.warn("[ImgBB Delete] HTTP response error status:", res.status);
      }
    } else {
      console.warn(`[ImgBB Delete] Could not parse imageId or imageHash from "${deleteUrl}"`);
    }
  } catch (error) {
    console.error("Failed to delete image from ImgBB:", error);
  }
  return false;
}
