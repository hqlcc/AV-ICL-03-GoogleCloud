const { randomUUID } = require('node:crypto');

/**
 * Repositório em memória com a mesma interface do Firestore.
 * Usado apenas em testes automatizados ou com USE_MEMORY_DB=true
 * (os dados se perdem quando a aplicação reinicia).
 */
const dados = new Map();

async function listar({ dataInicio, dataFim } = {}) {
    return [...dados.values()]
        .filter((m) => (!dataInicio || m.data >= dataInicio) && (!dataFim || m.data <= dataFim))
        .map((m) => ({ ...m }));
}

async function buscarPorId(id) {
    return dados.has(id) ? { ...dados.get(id) } : null;
}

async function criar(novo) {
    const mov = { id: randomUUID(), ...novo };
    dados.set(mov.id, mov);
    return { ...mov };
}

async function atualizar(id, alteracoes) {
    if (!dados.has(id)) return null;
    const mov = { ...dados.get(id), ...alteracoes, id };
    dados.set(id, mov);
    return { ...mov };
}

async function excluir(id) {
    return dados.delete(id);
}

function limpar() {
    dados.clear();
}

module.exports = { listar, buscarPorId, criar, atualizar, excluir, limpar };
