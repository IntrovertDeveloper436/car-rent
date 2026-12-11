import ImageKit from "imagekit";

let imagekitInstance: ImageKit | null = null;

export function isImageKitConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY?.trim() &&
      process.env.IMAGEKIT_PRIVATE_KEY?.trim() &&
      process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.trim()
  );
}

export function getImageKit(): ImageKit {
  if (!isImageKitConfigured()) {
    throw new Error(
      "ImageKit is not configured. Set NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT in .env.local."
    );
  }

  if (!imagekitInstance) {
    imagekitInstance = new ImageKit({
      publicKey: process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY!.trim(),
      privateKey: process.env.IMAGEKIT_PRIVATE_KEY!.trim(),
      urlEndpoint: process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT!.trim(),
    });
  }

  return imagekitInstance;
}
