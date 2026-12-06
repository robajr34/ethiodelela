import path from "node:path";
import multer from "multer";
import AppError from "../utils/appError.js";

export const MAX_IMAGES_PER_PROPERTY = 10;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TO_FORMAT = {
  "image/jpeg": "jpeg",
  "image/jpg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
};

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

/**
 * Inspects leading magic bytes of a Buffer to verify actual image file content.
 *
 * @param {Buffer} buffer
 * @returns {"jpeg" | "png" | "webp" | null}
 */
export const detectImageFormat = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return null;
  }

  // JPEG: FF D8 FF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }

  return null;
};

const imageFileFilter = (_req, file, callback) => {
  const mimeType = file?.mimetype?.toLowerCase();
  if (!mimeType || !MIME_TO_FORMAT[mimeType]) {
    return callback(
      new AppError(
        "Invalid file type. Only JPEG, JPG, PNG, and WEBP images are allowed.",
        400,
        { code: "INVALID_FILE_TYPE" }
      )
    );
  }

  const ext = path.extname(file.originalname || "").toLowerCase();
  if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
    return callback(
      new AppError(
        "Invalid file extension. Only .jpg, .jpeg, .png, and .webp are allowed.",
        400,
        { code: "INVALID_FILE_TYPE" }
      )
    );
  }

  return callback(null, true);
};

const createMulterInstance = (maxFiles) =>
  multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_IMAGE_SIZE_BYTES,
      files: maxFiles,
    },
    fileFilter: imageFileFilter,
  });

const mapMulterError = (err, maxFiles) => {
  if (err instanceof AppError) {
    return err;
  }

  if (err instanceof multer.MulterError) {
    switch (err.code) {
      case "LIMIT_FILE_SIZE":
        return new AppError("Each image must be 5 MB or smaller.", 400, {
          code: "IMAGE_TOO_LARGE",
        });
      case "LIMIT_FILE_COUNT":
        return new AppError(
          `Maximum ${maxFiles} images can be uploaded at once.`,
          400,
          { code: "TOO_MANY_IMAGES" }
        );
      case "LIMIT_UNEXPECTED_FILE":
        return new AppError(
          `Unexpected file field or more than ${maxFiles} image(s) uploaded.`,
          400,
          { code: "INVALID_UPLOAD_INPUT" }
        );
      default:
        return new AppError(err.message || "File upload error.", 400, {
          code: "UPLOAD_ERROR",
        });
    }
  }

  return err;
};

const validateFileContent = (file) => {
  const mimeType = file?.mimetype?.toLowerCase();
  const expectedFormat = MIME_TO_FORMAT[mimeType];
  const detectedFormat = detectImageFormat(file?.buffer);

  if (!expectedFormat || !detectedFormat || detectedFormat !== expectedFormat) {
    throw new AppError(
      `File "${file?.originalname || "image"}" has invalid or mismatched image content.`,
      400,
      { code: "INVALID_IMAGE_CONTENT" }
    );
  }
};

/**
 * Middleware for uploading 1 to 10 property images under the `images` field.
 */
export const uploadPropertyImages = (req, res, next) => {
  const uploader = createMulterInstance(MAX_IMAGES_PER_PROPERTY).array(
    "images",
    MAX_IMAGES_PER_PROPERTY
  );

  uploader(req, res, (err) => {
    if (err) {
      return next(mapMulterError(err, MAX_IMAGES_PER_PROPERTY));
    }

    if (!Array.isArray(req.files) || req.files.length === 0) {
      return next(
        new AppError("At least one image file is required.", 400, {
          code: "IMAGES_REQUIRED",
        })
      );
    }

    try {
      for (const file of req.files) {
        validateFileContent(file);
      }
    } catch (validationErr) {
      return next(validationErr);
    }

    return next();
  });
};

/**
 * Middleware for uploading a single replacement property image under the `image` field.
 */
export const uploadSinglePropertyImage = (req, res, next) => {
  const uploader = createMulterInstance(1).single("image");

  uploader(req, res, (err) => {
    if (err) {
      return next(mapMulterError(err, 1));
    }

    if (!req.file) {
      return next(
        new AppError("An image file is required.", 400, {
          code: "IMAGE_REQUIRED",
        })
      );
    }

    try {
      validateFileContent(req.file);
    } catch (validationErr) {
      return next(validationErr);
    }

    return next();
  });
};
