const { TIPOS, CATEGORIAS } = require('./constantes');
const { HttpError, hoje, dataValida, arredondar, normalizarCodigo } = require('./util');

/**
 * Valida e normaliza os dados de uma movimentação.
 * @param {object} corpo  dados recebidos
 * @param {{ parcial?: boolean }} opcoes  parcial=true para atualizações (PUT parcial)
 * @returns {object} dados limpos, prontos para gravar
 */
function validarMovimentacao(corpo, { parcial = false } = {}) {
    if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) {
        throw new HttpError(400, 'O corpo da requisição deve ser um objeto JSON');
    }

    const erros = [];
    const limpo = {};
    const presente = (campo) => corpo[campo] !== undefined && corpo[campo] !== null;

    // descricao
    if (presente('descricao')) {
        if (typeof corpo.descricao !== 'string' || !corpo.descricao.trim()) {
            erros.push('"descricao" deve ser um texto não vazio');
        } else if (corpo.descricao.length > 500) {
            erros.push('"descricao" deve ter no máximo 500 caracteres');
        } else {
            limpo.descricao = corpo.descricao.trim();
        }
    } else if (!parcial) {
        erros.push('"descricao" é obrigatória');
    }

    // tipo
    if (presente('tipo')) {
        const tipo = normalizarCodigo(corpo.tipo);
        if (!TIPOS.includes(tipo)) erros.push(`"tipo" deve ser ${TIPOS.join(' ou ')}`);
        else limpo.tipo = tipo;
    } else if (!parcial) {
        erros.push('"tipo" é obrigatório');
    }

    // valor
    if (presente('valor')) {
        const valor = typeof corpo.valor === 'string' ? Number(corpo.valor.replace(',', '.')) : corpo.valor;
        if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) {
            erros.push('"valor" deve ser um número maior que zero');
        } else {
            limpo.valor = arredondar(valor);
        }
    } else if (!parcial) {
        erros.push('"valor" é obrigatório');
    }

    // categoria
    if (presente('categoria')) {
        const categoria = normalizarCodigo(corpo.categoria);
        if (!CATEGORIAS.includes(categoria)) {
            erros.push(`"categoria" deve ser uma de: ${CATEGORIAS.join(', ')}`);
        } else {
            limpo.categoria = categoria;
        }
    } else if (!parcial) {
        erros.push('"categoria" é obrigatória');
    }

    // data (opcional: padrão = hoje)
    if (presente('data')) {
        if (!dataValida(corpo.data)) erros.push('"data" deve estar no formato AAAA-MM-DD');
        else limpo.data = corpo.data;
    } else if (!parcial) {
        limpo.data = hoje();
    }

    if (erros.length) throw new HttpError(400, 'Dados inválidos', erros);
    if (parcial && Object.keys(limpo).length === 0) {
        throw new HttpError(400, 'Informe ao menos um campo para atualizar');
    }
    return limpo;
}

module.exports = { validarMovimentacao };
