const { GoogleGenAI } = require('@google/genai');

let ai = null;

function cliente() {
    if (!process.env.GEMINI_API_KEY) {
        const erro = new Error('GEMINI_API_KEY não configurada');
        erro.status = 503;
        throw erro;
    }
    if (!ai) {
        ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
    return ai;
}

/**
 * Envia um prompt ao Gemini e devolve o texto gerado.
 * @param {string} prompt
 * @param {{ json?: boolean, temperatura?: number }} [opcoes]
 *   json: pede ao modelo que responda com application/json.
 */
async function gerarConteudo(prompt, opcoes = {}) {
    const config = {};
    if (opcoes.json) config.responseMimeType = 'application/json';
    if (opcoes.temperatura !== undefined) config.temperature = opcoes.temperatura;

    const response = await cliente().models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-3.5-flash',
        contents: prompt,
        config
    });

    return response.text;
}

module.exports = { gerarConteudo };
