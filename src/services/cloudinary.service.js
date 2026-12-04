import cloudinary from "../config/cloudinary.js";

class CloudinaryService {
    // Upload image buffer
    static uploadBuffer(buffer, options = {}) {
        return new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    resource_type: "image",
                    ...options
                },
                (error, result) => {
                    if (error) return reject(error);
                    resolve(result);
                }
            );

            stream.end(buffer);
        });
    }

    // Delete one image
    static async deleteImage(publicId) {
        if (!publicId) return null;

        const result = await cloudinary.uploader.destroy(publicId, {
            resource_type: "image",
            invalidate: true
        });

        if (!["ok", "not found"].includes(result.result)) {
            throw new Error(`Cloudinary deletion failed: ${publicId}`);
        }

        return result;
    }

    // Delete multiple images
    static async deleteMultiple(publicIds = []) {
        const uniqueIds = [...new Set(publicIds.filter(Boolean))];

        const results = await Promise.allSettled(
            uniqueIds.map(id => this.deleteImage(id))
        );

        return {
            deleted: results.filter(result => result.status === "fulfilled")
                .length,

            failed: results
                .filter(result => result.status === "rejected")
                .map(result => result.reason.message)
        };
    }
}

export default CloudinaryService;
