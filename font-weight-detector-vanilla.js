/**
 * FONT WEIGHT DETECTOR - Vanilla JavaScript
 * No dependencies, works in all modern browsers
 */

// ============================================
// CONFIGURATION
// ============================================

const FONT_CONFIG = {
    API_KEY: 'AIzaSyD-AKSZp4-z5YV8X6Bl8aTNwpLr24_EqrI',
    CACHE_ENABLED: true
};

// Weight name mapping
const WEIGHT_NAMES = {
    100: 'Thin',
    200: 'ExtraLight',
    300: 'Light',
    400: 'Regular',
    500: 'Medium',
    600: 'SemiBold',
    700: 'Bold',
    800: 'ExtraBold',
    900: 'Black'
};

// ============================================
// CACHE MANAGEMENT
// ============================================

class FontCache {
    constructor() {
        this.cache = new Map();
    }

    set(key, value) {
        this.cache.set(key, value);
    }

    get(key) {
        return this.cache.get(key);
    }

    has(key) {
        return this.cache.has(key);
    }

    clear() {
        this.cache.clear();
    }
}

const fontCache = new FontCache();

// ============================================
// METHOD 1: GOOGLE FONTS API
// ============================================

/**
 * Get available weights for a font from Google Fonts API
 * @param {string} fontName - Font family name
 * @returns {Promise<Object>} - { family, weights, variants, hasItalic }
 */
async function getGoogleFontWeights(fontName) {
    // Check cache
    if (FONT_CONFIG.CACHE_ENABLED && fontCache.has(fontName)) {
        return fontCache.get(fontName);
    }

    try {
        const response = await fetch(
            `https://www.googleapis.com/webfonts/v1/webfonts?key=${FONT_CONFIG.API_KEY}`
        );

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        // Find font
        const font = data.items.find(f =>
            f.family.toLowerCase() === fontName.toLowerCase()
        );

        if (!font) {
            throw new Error(`Font not found: ${fontName}`);
        }

        // Extract weights
        const weights = font.variants
            .filter(v => !v.includes('italic'))
            .map(v => v === 'regular' ? '400' : v)
            .sort((a, b) => parseInt(a) - parseInt(b));

        const result = {
            family: font.family,
            weights: [...new Set(weights)], // Remove duplicates
            variants: font.variants,
            hasItalic: font.variants.some(v => v.includes('italic')),
            category: font.category
        };

        // Cache result
        if (FONT_CONFIG.CACHE_ENABLED) {
            fontCache.set(fontName, result);
        }

        return result;
    } catch (error) {
        console.error(`Error getting font weights for ${fontName}:`, error);
        return {
            family: fontName,
            weights: ['400'],
            error: error.message
        };
    }
}

// ============================================
// METHOD 2: PARSE FONT CSS
// ============================================

/**
 * Extract font weights from a CSS file
 * @param {string} cssUrl - URL to CSS file containing @font-face declarations
 * @returns {Promise<Array>} - Array of weight strings
 */
async function extractFontWeightsFromCSS(cssUrl) {
    try {
        const response = await fetch(cssUrl);
        const css = await response.text();

        // Extract font-weight values
        const weights = new Set();
        const regex = /font-weight:\s*(\d+)/g;
        let match;

        while ((match = regex.exec(css)) !== null) {
            weights.add(match[1]);
        }

        const sortedWeights = Array.from(weights)
            .sort((a, b) => parseInt(a) - parseInt(b));

        return sortedWeights;
    } catch (error) {
        console.error('Error parsing CSS:', error);
        return ['400'];
    }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get weight name from weight number
 * @param {number|string} weight - Weight value (100-900)
 * @returns {string} - Weight name (Thin, Bold, etc.)
 */
function getWeightName(weight) {
    const w = parseInt(weight);
    return WEIGHT_NAMES[w] || weight;
}

/**
 * Build Google Fonts import URL
 * @param {string} fontFamily - Font family name
 * @param {Array<string>} weights - Array of weight strings
 * @returns {string} - Full Google Fonts URL
 */
function buildGoogleFontUrl(fontFamily, weights) {
    const fontParam = fontFamily.replace(/ /g, '+');
    const weightParam = Array.isArray(weights) 
        ? weights.join(';')
        : weights;
    return `https://fonts.googleapis.com/css2?family=${fontParam}:wght@${weightParam}`;
}

/**
 * Load font into page via link tag
 * @param {string} fontFamily - Font family name
 * @param {string|Array} weight - Single weight or array of weights
 */
function loadFont(fontFamily, weight) {
    const url = buildGoogleFontUrl(fontFamily, weight);
    
    // Check if already loaded
    const existing = document.querySelector(`link[href="${url}"]`);
    if (existing) return;

    // Create and append link
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    document.head.appendChild(link);
}

/**
 * Apply font to element
 * @param {HTMLElement} element - Target element
 * @param {string} fontFamily - Font family name
 * @param {string} weight - Weight value (e.g., '700')
 */
function applyFont(element, fontFamily, weight = '400') {
    if (!element) return;
    element.style.fontFamily = `'${fontFamily}', sans-serif`;
    element.style.fontWeight = weight;
}

// ============================================
// FILTERING & SEARCHING
// ============================================

/**
 * Find fonts that have specific weights
 * @param {Array<Object>} fonts - Array of font objects from API
 * @param {Array<string>} requiredWeights - Weights like ['400', '700']
 * @returns {Array<Object>} - Filtered fonts
 */
function filterFontsByWeights(fonts, requiredWeights) {
    return fonts.filter(font => {
        const weights = extractWeights(font);
        return requiredWeights.every(w => weights.includes(w));
    });
}

/**
 * Extract weights from font object
 * @param {Object} font - Font object from Google Fonts API
 * @returns {Array<string>} - Array of weight strings
 */
function extractWeights(font) {
    if (!font.variants) return ['400'];
    
    const weights = font.variants
        .filter(v => !v.includes('italic'))
        .map(v => v === 'regular' ? '400' : v);
    
    return [...new Set(weights)].sort((a, b) => parseInt(a) - parseInt(b));
}

/**
 * Search fonts by name
 * @param {Array<Object>} fonts - Array of font objects
 * @param {string} query - Search query
 * @returns {Array<Object>} - Matching fonts
 */
function searchFonts(fonts, query) {
    const q = query.toLowerCase();
    return fonts.filter(font =>
        font.family.toLowerCase().includes(q)
    );
}

// ============================================
// BATCH OPERATIONS
// ============================================

/**
 * Get fonts and their weights in batch
 * @param {Array<string>} fontNames - Array of font names
 * @returns {Promise<Object>} - Map of font name to weights
 */
async function getBatchFontWeights(fontNames) {
    const results = {};

    for (const name of fontNames) {
        results[name] = await getGoogleFontWeights(name);
    }

    return results;
}

/**
 * Load multiple fonts at once
 * @param {Object} fontMap - { fontName: [weights] }
 */
async function loadMultipleFonts(fontMap) {
    for (const [fontName, weights] of Object.entries(fontMap)) {
        const url = buildGoogleFontUrl(fontName, weights);
        loadFont(fontName, weights);
    }
}

// ============================================
// COMPLETE FONT MANAGER CLASS
// ============================================

class FontManager {
    constructor(apiKey = FONT_CONFIG.API_KEY) {
        this.apiKey = apiKey;
        this.loadedFonts = new Set();
        this.fontCache = new FontCache();
    }

    /**
     * Get all available fonts
     * @param {number} limit - Number of fonts to fetch (default: 100)
     * @returns {Promise<Array>}
     */
    async getAllFonts(limit = 100) {
        try {
            const response = await fetch(
                `https://www.googleapis.com/webfonts/v1/webfonts?key=${this.apiKey}&sort=popularity`
            );
            const data = await response.json();
            return data.items.slice(0, limit);
        } catch (error) {
            console.error('Error fetching fonts:', error);
            return [];
        }
    }

    /**
     * Get weights for a font
     * @param {string} fontName - Font family name
     * @returns {Promise<Object>}
     */
    async getWeights(fontName) {
        // Check cache
        if (this.fontCache.has(fontName)) {
            return this.fontCache.get(fontName);
        }

        const result = await getGoogleFontWeights(fontName);
        this.fontCache.set(fontName, result);
        return result;
    }

    /**
     * Check if font has specific weight
     * @param {string} fontName - Font family name
     * @param {string} weight - Weight to check
     * @returns {Promise<boolean>}
     */
    async hasWeight(fontName, weight) {
        const data = await this.getWeights(fontName);
        return data.weights.includes(weight.toString());
    }

    /**
     * Load font
     * @param {string} fontName - Font family name
     * @param {string|Array} weights - Weight(s) to load
     * @returns {Promise<void>}
     */
    async loadFont(fontName, weights = '400') {
        const key = `${fontName}:${weights}`;
        if (this.loadedFonts.has(key)) return;

        const url = buildGoogleFontUrl(fontName, weights);
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = url;
        document.head.appendChild(link);

        this.loadedFonts.add(key);
    }

    /**
     * Filter fonts by weights
     * @param {Array<Object>} fonts - Font objects
     * @param {Array<string>} requiredWeights - Required weights
     * @returns {Array<Object>}
     */
    filterByWeights(fonts, requiredWeights) {
        return fonts.filter(font => {
            const weights = extractWeights(font);
            return requiredWeights.every(w => weights.includes(w));
        });
    }

    /**
     * Search fonts
     * @param {Array<Object>} fonts - Font objects
     * @param {string} query - Search query
     * @returns {Array<Object>}
     */
    search(fonts, query) {
        return searchFonts(fonts, query);
    }

    /**
     * Clear cache
     */
    clearCache() {
        this.fontCache.clear();
    }
}

// ============================================
// EXPORT FOR USE
// ============================================

// For browser global
if (typeof window !== 'undefined') {
    window.FontManager = FontManager;
    window.getGoogleFontWeights = getGoogleFontWeights;
    window.extractFontWeightsFromCSS = extractFontWeightsFromCSS;
    window.getWeightName = getWeightName;
    window.buildGoogleFontUrl = buildGoogleFontUrl;
    window.loadFont = loadFont;
    window.applyFont = applyFont;
    window.searchFonts = searchFonts;
    window.filterFontsByWeights = filterFontsByWeights;
    window.extractWeights = extractWeights;
    window.WEIGHT_NAMES = WEIGHT_NAMES;
}

// For Node.js/ES6 module
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        FontManager,
        getGoogleFontWeights,
        extractFontWeightsFromCSS,
        getWeightName,
        buildGoogleFontUrl,
        loadFont,
        applyFont,
        searchFonts,
        filterFontsByWeights,
        extractWeights,
        WEIGHT_NAMES
    };
}
