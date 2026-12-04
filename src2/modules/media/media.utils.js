import crypto from "crypto";

export const generateMediaId = () => {
  return crypto.randomUUID();
};

export const extractPublicIds = (mediaGroup) => {
  if (!mediaGroup?.variants?.length) return [];

  return mediaGroup.variants
    .map((variant) => variant.publicId)
    .filter(Boolean);
};

export const extractMediaIds = (groups = []) => {
  return [
    ...new Set(
      groups
        .map((group) =>
          group?._id?.toString() || group?.toString()
        )
        .filter(Boolean)
    ),
  ];
};

export const isValidMediaStatus = (status) => {
  return ["uploading", "ready", "failed", "deleting", "deleted"]
    .includes(status);
};

export const getMediaVariant = (media, variantName = "original") => {
  if (!media?.variants?.length) return null;

  return (
    media.variants.find((item) => item.name === variantName) ||
    media.variants[0]
  );
};

export const getMediaUrl = (media, variantName = "original") => {
  return getMediaVariant(media, variantName)?.url || null;
};