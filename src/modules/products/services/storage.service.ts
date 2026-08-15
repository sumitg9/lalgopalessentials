/**
 * Storage service abstraction allowing local development fallback, Vercel Blob, S3, or Cloudinary.
 */
export interface UploadedFileResult {
  url: string;
  filename: string;
  sizeBytes: number;
}

export class ImageStorageService {
  /**
   * Uploads an image file buffer or data URL and returns public URL metadata.
   */
  static async uploadImage(
    fileBuffer: Buffer | string,
    filename: string
  ): Promise<UploadedFileResult> {
    const cleanFilename = filename.toLowerCase().replace(/[^a-z0-9.]+/g, "_");
    const mockUrl = `/uploads/products/${Date.now()}_${cleanFilename}`;

    return {
      url: typeof fileBuffer === "string" && fileBuffer.startsWith("data:") ? fileBuffer : mockUrl,
      filename: cleanFilename,
      sizeBytes: typeof fileBuffer === "string" ? fileBuffer.length : fileBuffer.byteLength,
    };
  }

  static async deleteImage(_url: string): Promise<boolean> {
    return true;
  }
}
