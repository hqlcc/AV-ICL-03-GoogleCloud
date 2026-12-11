const { obterFirestore } = require('../firebase');
const { COLECAO } = require('../constantes');

function colecao() {
    return obterFirestore().collection(COLECAO);
}

function paraObjeto(doc) {
    return { id: doc.id, ...doc.data() };
}

/**
 * As datas são gravadas como texto no formato AAAA-MM-DD, o que permite
 * filtrar por período com uma única consulta de intervalo (sem índice composto).
 * Os filtros por tipo/categoria são aplicados em memória pelo serviço.
 */
async function listar({ dataInicio, dataFim } = {}) {
    let consulta = colecao();
    if (dataInicio) consulta = consulta.where('data', '>=', dataInicio);
    if (dataFim) consulta = consulta.where('data', '<=', dataFim);

    const snapshot = await consulta.get();
    return snapshot.docs.map(paraObjeto);
}

async function buscarPorId(id) {
    const doc = await colecao().doc(id).get();
    return doc.exists ? paraObjeto(doc) : null;
}

async function criar(dados) {
    const ref = await colecao().add(dados);
    return { id: ref.id, ...dados };
}

async function atualizar(id, dados) {
    const ref = colecao().doc(id);
    const doc = await ref.get();
    if (!doc.exists) return null;
    await ref.update(dados);
    return { id, ...doc.data(), ...dados };
}

async function excluir(id) {
    const ref = colecao().doc(id);
    const doc = await ref.get();
    if (!doc.exists) return false;
    await ref.delete();
    return true;
}

module.exports = { listar, buscarPorId, criar, atualizar, excluir };
