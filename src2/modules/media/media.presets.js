export const MEDIA_PRESETS = {
    product: {
        folder: "ecommerce/products",
        format: "webp",
        quality: 85,

        variants: [
            {
                name: "original",
                width: 1200,
                height: 1200,
                fit: "inside"
            },
            {
                name: "card",
                width: 600,
                height: 600,
                fit: "cover"
            },
            {
                name: "thumbnail",
                width: 200,
                height: 200,
                fit: "cover"
            }
        ]
    },

    productVariant: {
        folder: "ecommerce/product-variants",
        format: "webp",
        quality: 85,

        variants: [
            {
                name: "original",
                width: 1000,
                height: 1000,
                fit: "inside"
            },
            {
                name: "swatch",
                width: 300,
                height: 300,
                fit: "cover"
            }
        ]
    },

    banner: {
        folder: "ecommerce/banners",
        format: "webp",
        quality: 85,

        variants: [
            {
                name: "desktop",
                width: 1920,
                height: 600,
                fit: "cover"
            },
            {
                name: "tablet",
                width: 1024,
                height: 500,
                fit: "cover"
            },
            {
                name: "mobile",
                width: 640,
                height: 800,
                fit: "cover"
            }
        ]
    },

    promotion: {
        folder: "ecommerce/promotions",
        format: "webp",
        quality: 85,

        variants: [
            {
                name: "large",
                width: 1000,
                height: 600,
                fit: "cover"
            },
            {
                name: "card",
                width: 500,
                height: 300,
                fit: "cover"
            }
        ]
    },

    category: {
        folder: "ecommerce/categories",
        format: "webp",
        quality: 85,

        variants: [
            {
                name: "large",
                width: 800,
                height: 800,
                fit: "cover"
            },
            {
                name: "thumbnail",
                width: 300,
                height: 300,
                fit: "cover"
            }
        ]
    },

    seller: {
        folder: "ecommerce/sellers",
        format: "webp",
        quality: 85,

        variants: [
            {
                name: "logo",
                width: 500,
                height: 500,
                fit: "contain"
            },
            {
                name: "cover",
                width: 1400,
                height: 500,
                fit: "cover"
            }
        ]
    },

    avatar: {
        folder: "ecommerce/avatars",
        format: "webp",
        quality: 80,

        variants: [
            {
                name: "profile",
                width: 400,
                height: 400,
                fit: "cover"
            }
        ]
    }
};
