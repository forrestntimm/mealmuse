// Image Helper - Safely handle image URLs
// Prevents crashes from malformed URLs

export const safeImageUrl = (url?: string) => {
  if (!url) return null;

  try {
    return encodeURI(url.trim());
  } catch {
    return null;
  }
};

// Fallback placeholder image
export const PLACEHOLDER_IMAGE = 'https://via.placeholder.com/400x300/4CAF50/FFFFFF?text=Recipe';

// Get image source with fallback
export const getImageSource = (url?: string) => {
  const safeUrl = safeImageUrl(url);
  return safeUrl ? { uri: safeUrl } : { uri: PLACEHOLDER_IMAGE };
};
