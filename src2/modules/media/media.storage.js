import cloudinary from "../../config/cloudinary.js";

class MediaStorage {
  static upload(buffer, options = {}) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          resource_type: "image",
          overwrite: false,
          ...options,
        },
        (error, result) => {
          if (error) return reject(error);

          resolve({
            publicId: result.public_id,
            url: result.secure_url,
            width: result.width,
            height: result.height,
            format: result.format,
            bytes: result.bytes,
          });
        }
      );

      stream.end(buffer);
    });
  }

  static async delete(publicId) {
    if (!publicId) return;

    const result = await cloudinary.uploader.destroy(
      publicId,
      {
        resource_type: "image",
        invalidate: true,
      }
    );

    if (!["ok", "not found"].includes(result.result)) {
      throw new Error(
        `Unable to delete Cloudinary image: ${publicId}`
      );
    }

    return result;
  }
}

export default MediaStorage;


// This provider abstraction is important. If you later migrate from Cloudinary to another storage provider, you only need to implement the same methods in a different provider.





 