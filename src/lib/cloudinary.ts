import crypto from "crypto";

export function getCloudinaryConfig() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  return {
    cloudName,
    apiKey,
    apiSecret,
    isConfigured: Boolean(cloudName && apiKey && apiSecret),
  };
}

/**
 * Generates a signed upload payload for Cloudinary direct client upload.
 */
export function signCloudinaryUpload(folder = "memory-garden") {
  const { cloudName, apiKey, apiSecret, isConfigured } = getCloudinaryConfig();
  if (!isConfigured || !cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary chưa được cấu hình biến môi trường.");
  }

  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
  };
}
