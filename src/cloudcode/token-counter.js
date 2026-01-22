/**
 * Token Counter
 * Counts tokens using Google Generative Language API
 */

import { ANTIGRAVITY_HEADERS, getModelFamily } from '../constants.js';
import { convertAnthropicToGoogle } from '../format/request-converter.js';
import { logger } from '../utils/logger.js';

// Google Generative Language API endpoint for token counting
const GENERATIVE_LANGUAGE_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta';

// Model mapping: Anthropic model names to Gemini model names for token counting
// Since we're proxying through Gemini, we count tokens using the corresponding Gemini model
const TOKEN_COUNT_MODEL_MAP = {
    // Claude models -> use gemini-2.0-flash for token counting (fast, accurate)
    'claude-opus-4-5-thinking': 'gemini-2.0-flash',
    'claude-sonnet-4-5-thinking': 'gemini-2.0-flash',
    'claude-sonnet-4-5': 'gemini-2.0-flash',
    // Gemini models -> use the same base model
    'gemini-3-flash': 'gemini-2.0-flash',
    'gemini-3-pro-low': 'gemini-2.0-flash',
    'gemini-3-pro-high': 'gemini-2.0-flash',
};

/**
 * Get the Gemini model name for token counting
 * @param {string} model - The requested model name
 * @returns {string} Gemini model name for token counting
 */
function getTokenCountModel(model) {
    // Remove context window suffix (e.g., [1m])
    const baseModel = model.replace(/\[\d+[mk]?\]$/i, '');
    return TOKEN_COUNT_MODEL_MAP[baseModel] || 'gemini-2.0-flash';
}

/**
 * Simple token estimation (fallback)
 * Uses a rough estimate of ~4 characters per token for English text
 * @param {string} text - Text to estimate tokens for
 * @returns {number} Estimated token count
 */
export function estimateTokensSimple(text) {
    if (!text) return 0;
    // Average ~4 characters per token for mixed content
    // This is conservative and works reasonably for both English and code
    return Math.ceil(text.length / 4);
}

/**
 * Count tokens using Google Generative Language API
 *
 * @param {Object} request - Anthropic format request with messages, system, model
 * @param {string} token - OAuth access token
 * @returns {Promise<{input_tokens: number}>} Token count result
 */
export async function countTokens(request, token) {
    const { messages, system, model } = request;

    try {
        // Convert Anthropic format to Google format
        const googleRequest = convertAnthropicToGoogle({
            messages,
            system,
            model: model || 'gemini-2.0-flash'
        });

        // Get the appropriate model for token counting
        const countModel = getTokenCountModel(model || 'gemini-2.0-flash');

        // Build the request body for countTokens API
        const requestBody = {
            contents: googleRequest.contents
        };

        // Add system instruction if present
        if (googleRequest.systemInstruction) {
            requestBody.systemInstruction = googleRequest.systemInstruction;
        }

        const url = `${GENERATIVE_LANGUAGE_ENDPOINT}/models/${countModel}:countTokens`;

        logger.debug(`[TokenCounter] Counting tokens with model: ${countModel}`);

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                ...ANTIGRAVITY_HEADERS
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorText = await response.text();
            logger.warn(`[TokenCounter] API error: ${response.status} - ${errorText}`);
            throw new Error(`Token counting API error: ${response.status}`);
        }

        const result = await response.json();

        // The API returns { totalTokens: number }
        const totalTokens = result.totalTokens || 0;

        logger.debug(`[TokenCounter] Token count: ${totalTokens}`);

        return { input_tokens: totalTokens };

    } catch (error) {
        logger.warn(`[TokenCounter] API call failed, using estimation: ${error.message}`);

        // Fallback to simple estimation
        const textContent = JSON.stringify({ messages, system });
        const estimated = estimateTokensSimple(textContent);

        logger.debug(`[TokenCounter] Estimated tokens (fallback): ${estimated}`);

        return { input_tokens: estimated };
    }
}
