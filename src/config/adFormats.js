/**
 * Simplified Ad Formats Configuration
 */

const AD_FORMATS = {
    'standard_poster': {
        id: 'standard_poster',
        name: 'Standard Ad Poster',
        dimensions: {
            width: 1080,
            height: 1080
        },
        aspectRatio: 1, // 1:1
        maxSize: 5 * 1024 * 1024, // 5MB
        allowedMediaTypes: ['image']
    }
};

const getFormatById = (id) => AD_FORMATS[id] || AD_FORMATS['standard_poster'];

const validateDimensions = (width, height, formatId) => {
    const format = getFormatById(formatId);
    const actualRatio = width / height;
    const tolerance = 0.05;

    const isValid = Math.abs(actualRatio - format.aspectRatio) <= tolerance;

    if (!isValid) {
        return {
            isValid: false,
            error: `Invalid aspect ratio. Expected ${format.aspectRatio}, got ${actualRatio.toFixed(2)}`,
            expected: format.aspectRatio,
            actual: actualRatio
        };
    }

    return { isValid: true };
};

const validateFileSize = (size, formatId) => {
    const format = getFormatById(formatId);
    const isValid = size <= format.maxSize;

    if (!isValid) {
        return {
            isValid: false,
            error: `File too large. Maximum allowed size is ${format.maxSize / (1024 * 1024)}MB`,
            maxAllowed: format.maxSize,
            actualSize: size
        };
    }

    return { isValid: true };
};

const calculateAspectRatio = (width, height) => (width / height).toFixed(2);

const getFormatsByAspectRatio = (ratio, tolerance = 0.1) => {
    return Object.values(AD_FORMATS).filter(f => Math.abs(f.aspectRatio - ratio) <= tolerance);
};

const getAllFormats = () => Object.values(AD_FORMATS);

module.exports = {
    getFormatById,
    validateDimensions,
    validateFileSize,
    calculateAspectRatio,
    getFormatsByAspectRatio,
    getAllFormats
};
