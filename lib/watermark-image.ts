import sharp from "sharp";

const MAX_LOGO_SIZE = 220;
const LOGO_SIZE_RATIO = 0.2;
const EDGE_MARGIN_RATIO = 0.025;

export async function addLogoWatermark(
  imageBuffer: Buffer,
  logoBuffer: Buffer,
): Promise<Buffer> {
  const metadata = await sharp(imageBuffer).metadata();
  if (!metadata.width || !metadata.height) {
    throw new Error("Could not determine image dimensions");
  }

  const rotated =
    metadata.orientation !== undefined &&
    metadata.orientation >= 5 &&
    metadata.orientation <= 8;
  const width = rotated ? metadata.height : metadata.width;
  const height = rotated ? metadata.width : metadata.height;
  const shortestSide = Math.min(width, height);
  const margin = Math.min(
    Math.round(shortestSide * EDGE_MARGIN_RATIO),
    Math.floor((shortestSide - 1) / 2),
  );
  const logoSize = Math.max(
    1,
    Math.min(
      MAX_LOGO_SIZE,
      Math.floor(shortestSide * LOGO_SIZE_RATIO),
      width - margin * 2,
      height - margin * 2,
    ),
  );
  const left = width - logoSize - margin;

  const circularMask = Buffer.from(
    `<svg width="${logoSize}" height="${logoSize}" viewBox="0 0 ${logoSize} ${logoSize}"><circle cx="${logoSize / 2}" cy="${logoSize / 2}" r="${logoSize / 2}" fill="white"/></svg>`,
  );
  const logo = await sharp(logoBuffer)
    .resize(logoSize, logoSize)
    .composite([{ input: circularMask, blend: "dest-in" }])
    .png()
    .toBuffer();

  const image = sharp(imageBuffer, {
    animated: (metadata.pages ?? 1) > 1,
  })
    .rotate()
    .composite([{ input: logo, left, top: margin }]);

  return image.toBuffer();
}
