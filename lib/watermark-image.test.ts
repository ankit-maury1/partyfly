import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { addLogoWatermark } from "./watermark-image";

async function createImage(width: number, height: number, color: { r: number; g: number; b: number }) {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: color,
    },
  })
    .png()
    .toBuffer();
}

async function pixelAt(image: Buffer, left: number, top: number) {
  const { data } = await sharp(image)
    .extract({ left, top, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return [...data];
}

describe("addLogoWatermark", () => {
  const redLogo = createImage(20, 20, { r: 255, g: 0, b: 0 });

  it("places the resized logo inside the top-right edge of landscape images", async () => {
    const source = await createImage(400, 200, { r: 0, g: 0, b: 255 });
    const watermarked = await addLogoWatermark(source, await redLogo);
    const metadata = await sharp(watermarked).metadata();

    expect([metadata.width, metadata.height]).toEqual([400, 200]);
    expect(await pixelAt(watermarked, 375, 25)).toEqual([255, 0, 0]);
    expect(await pixelAt(watermarked, 5, 5)).toEqual([0, 0, 255]);
  });

  it("places the logo at the top-right of portrait images", async () => {
    const source = await createImage(200, 400, { r: 0, g: 0, b: 255 });
    const watermarked = await addLogoWatermark(source, await redLogo);

    expect(await pixelAt(watermarked, 175, 25)).toEqual([255, 0, 0]);
    expect(await pixelAt(watermarked, 25, 25)).toEqual([0, 0, 255]);
  });

  it("places the logo at the visual top-right after EXIF rotation", async () => {
    const source = await sharp(await createImage(400, 200, { r: 0, g: 0, b: 255 }))
      .withMetadata({ orientation: 6 })
      .png()
      .toBuffer();
    const watermarked = await addLogoWatermark(source, await redLogo);
    const metadata = await sharp(watermarked).metadata();

    expect([metadata.width, metadata.height]).toEqual([200, 400]);
    expect(await pixelAt(watermarked, 175, 25)).toEqual([255, 0, 0]);
  });

  it("handles small images without placing the logo outside their bounds", async () => {
    const source = await createImage(12, 8, { r: 0, g: 0, b: 255 });
    const watermarked = await addLogoWatermark(source, await redLogo);
    const metadata = await sharp(watermarked).metadata();

    expect([metadata.width, metadata.height]).toEqual([12, 8]);
  });
});
