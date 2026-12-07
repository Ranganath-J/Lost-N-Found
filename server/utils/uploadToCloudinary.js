const fs = require("fs");
const path = require("path");
const { cloudinary, isCloudinaryConfigured } = require("../config/cloudinary");

const LOCAL_UPLOADS_DIR = path.join(__dirname, "..", "uploads");

// Upload an image buffer to Cloudinary, or save to /server/uploads if Cloudinary is not configured
async function uploadImage(file, baseUrl = "") {
  if (!file) return { imageUrl: "", imageId: "" };

  if (isCloudinaryConfigured()) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "campus-lost-and-found",
          resource_type: "image",
        },
        (error, uploadResult) => {
          if (error) return reject(error);
          resolve(uploadResult);
        }
      );
      stream.end(file.buffer);
    });

    return {
      imageUrl: result.secure_url,
      imageId: result.public_id,
    };
  }

  // Fallback for local development without Cloudinary credentials
  if (!fs.existsSync(LOCAL_UPLOADS_DIR)) {
    fs.mkdirSync(LOCAL_UPLOADS_DIR, { recursive: true });
  }

  const ext = path.extname(file.originalname) || ".jpg";
  const filename = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  const filePath = path.join(LOCAL_UPLOADS_DIR, filename);

  await fs.promises.writeFile(filePath, file.buffer);

  return {
    imageUrl: `${baseUrl}/uploads/${filename}`,
    imageId: `local:${filename}`,
  };
}

// Delete an uploaded image from Cloudinary or local /server/uploads
async function deleteImage(imageId) {
  if (!imageId) return;

  if (imageId.startsWith("local:")) {
    const filename = imageId.slice("local:".length);
    const filePath = path.join(LOCAL_UPLOADS_DIR, filename);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
    return;
  }

  if (isCloudinaryConfigured()) {
    await cloudinary.uploader.destroy(imageId);
  }
}

module.exports = { uploadImage, deleteImage };
