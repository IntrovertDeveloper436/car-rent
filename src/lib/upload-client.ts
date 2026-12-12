export interface ImageKitUploadedFile {
  url: string;
  fileId: string;
  name: string;
  thumbnailUrl?: string;
}

function isSupportedDocumentFile(file: File, allowPdf: boolean): boolean {
  if (file.type.startsWith("image/")) return true;
  if (
    allowPdf &&
    (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"))
  ) {
    return true;
  }
  return false;
}

/**
 * Uploads an image or PDF document directly from the browser to ImageKit
 * using short-lived signed authentication parameters fetched from /api/imagekit/auth.
 */
export async function uploadDocumentToImageKit(
  file: File,
  token: string | null,
  folder = "/car-rental",
  allowPdf = true
): Promise<ImageKitUploadedFile> {
  if (!isSupportedDocumentFile(file, allowPdf)) {
    throw new Error(
      allowPdf
        ? "Only image files (JPG/PNG/WEBP) or PDF documents are supported."
        : "Only image files are supported."
    );
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error("File must be 10 MB or smaller.");
  }

  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const authRes = await fetch("/api/imagekit/auth", { headers });
  const authData = await authRes.json();

  if (!authRes.ok) {
    throw new Error(authData.error || "Failed to get ImageKit upload token.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("fileName", file.name);
  formData.append("publicKey", authData.publicKey);
  formData.append("signature", authData.signature);
  formData.append("expire", String(authData.expire));
  formData.append("token", authData.token);
  formData.append("folder", folder);
  formData.append("useUniqueFileName", "true");

  const uploadRes = await fetch(
    "https://upload.imagekit.io/api/v1/files/upload",
    {
      method: "POST",
      body: formData,
    }
  );
  const uploadData = await uploadRes.json();

  if (!uploadRes.ok) {
    throw new Error(uploadData.message || "ImageKit upload failed.");
  }

  return {
    url: uploadData.url,
    fileId: uploadData.fileId,
    name: uploadData.name,
    thumbnailUrl: uploadData.thumbnailUrl,
  };
}

export async function uploadImageToImageKit(
  file: File,
  token: string | null,
  folder = "/car-rental"
): Promise<ImageKitUploadedFile> {
  return uploadDocumentToImageKit(file, token, folder, false);
}
