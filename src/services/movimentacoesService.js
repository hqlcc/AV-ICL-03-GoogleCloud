const repo = require('../repositories');
const { validarMovimentacao } = require('../validacao');
const { HttpError, normalizarCodigo } = require('../util');

/** Lista movimentações com filtros opcionais, ordenadas da mais recente para a mais antiga. */
async function listar({ dataInicio, dataFim, tipo, categoria } = {}) {
    let lista = await repo.listar({ dataInicio, dataFim });
    if (tipo) lista = lista.filter((m) => m.tipo === normalizarCodigo(tipo));
    if (categoria) lista = lista.filter((m) => m.categoria === normalizarCodigo(categoria));
    return lista.sort((a, b) => b.data.localeCompare(a.data) || String(b.criadoEm).localeCompare(String(a.criadoEm)));
}

async function buscar(id) {
    const mov = await repo.buscarPorId(id);
    if (!mov) throw new HttpError(404, 'Movimentação não encontrada');
    return mov;
}

async function criar(corpo) {
    const dados = validarMovimentacao(corpo);
    const agora = new Date().toISOString();
    return repo.criar({ ...dados, criadoEm: agora, atualizadoEm: agora });
}

async function atualizar(id, corpo) {
    const dados = validarMovimentacao(corpo, { parcial: true });
    const mov = await repo.atualizar(id, { ...dados, atualizadoEm: new Date().toISOString() });
    if (!mov) throw new HttpError(404, 'Movimentação não encontrada');
    return mov;
}

async function excluir(id) {
    const ok = await repo.excluir(id);
    if (!ok) throw new HttpError(404, 'Movimentação não encontrada');
}

module.exports = { listar, buscar, criar, atualizar, excluir };
