import { v2 as cloudinary } from "cloudinary";
import env from "./env.js";
import AppError from "../utils/appError.js";
import logger from "../utils/logger.js";

export const PROPERTY_IMAGES_FOLDER = env.CLOUDINARY_PROPERTY_FOLDER;

let isConfigured = false;

/**
 * Ensures Cloudinary is configured with server-side credentials before any API call.
 *
 * @returns {typeof cloudinary}
 */
export const configureCloudinary = () => {
  const cloudName = env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_API_KEY;
  const apiSecret = env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError("Cloudinary credentials are not configured.", 500, {
      code: "CLOUDINARY_CONFIG_ERROR",
    });
  }

  if (!isConfigured) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    isConfigured = true;
  }

  return cloudinary;
};

/**
 * Uploads an image buffer to Cloudinary's dedicated property folder with optimization.
 *
 * @param {Buffer} buffer
 * @returns {Promise<{ url: string, publicId: string }>}
 */
export const uploadPropertyImageBuffer = async (buffer) => {
  const client = configureCloudinary();

  return new Promise((resolve, reject) => {
    const uploadStream = client.uploader.upload_stream(
      {
        folder: PROPERTY_IMAGES_FOLDER,
        resource_type: "image",
        unique_filename: true,
        use_filename: false,
        overwrite: false,
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [
          { width: 1920, height: 1440, crop: "limit" },
          { quality: "auto:good", fetch_format: "webp" },
        ],
      },
      (err, result) => {
        if (err || !result?.secure_url || !result?.public_id) {
          logger.error(
            { err: err ? { message: err.message, http_code: err.http_code } : undefined },
            "Cloudinary upload failed"
          );
          return reject(
            new AppError("Failed to upload image to storage.", 502, {
              code: "CLOUDINARY_UPLOAD_FAILED",
            })
          );
        }

        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    uploadStream.end(buffer);
  });
};

/**
 * Deletes a single image from Cloudinary by publicId.
 *
 * @param {string} publicId
 * @returns {Promise<void>}
 */
export const deleteCloudinaryImage = async (publicId) => {
  const client = configureCloudinary();

  let response;
  try {
    response = await client.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });
  } catch (err) {
    logger.error(
      { publicId, err: { message: err?.message, http_code: err?.http_code } },
      "Cloudinary delete failed"
    );
    throw new AppError("Failed to delete image from storage.", 502, {
      code: "CLOUDINARY_DELETE_FAILED",
    });
  }

  if (response?.result !== "ok" && response?.result !== "not found") {
    logger.error({ publicId, result: response?.result }, "Unexpected Cloudinary destroy result");
    throw new AppError("Failed to delete image from storage.", 502, {
      code: "CLOUDINARY_DELETE_FAILED",
    });
  }
};

/**
 * Best-effort cleanup of multiple Cloudinary publicIds to prevent orphaned assets.
 *
 * @param {string[]} publicIds
 * @returns {Promise<void>}
 */
export const cleanupCloudinaryImages = async (publicIds = []) => {
  if (!Array.isArray(publicIds) || publicIds.length === 0) return;

  const results = await Promise.allSettled(
    publicIds.map((publicId) => deleteCloudinaryImage(publicId))
  );

  results.forEach((result, index) => {
    if (result.status === "rejected") {
      logger.error(
        { publicId: publicIds[index], err: result.reason?.message },
        "Failed to clean up orphaned Cloudinary image"
      );
    }
  });
};
