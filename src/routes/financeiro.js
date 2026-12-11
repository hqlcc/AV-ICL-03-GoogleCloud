const { Router } = require('express');
const movimentacoes = require('../services/movimentacoesService');
const financeiro = require('../services/financeiroService');
const { periodoDaQuery, rota } = require('../util');

const router = Router();

// Todos aceitam filtro opcional de período: ?mes=&ano=, ?ano= ou ?dataInicio=&dataFim=

router.get('/saldo', rota(async (req, res) => {
    const periodo = periodoDaQuery(req.query);
    const lista = await movimentacoes.listar(periodo);
    const { saldo } = financeiro.calcularResumo(lista);
    res.json({ periodo, saldo });
}));

router.get('/resumo', rota(async (req, res) => {
    const periodo = periodoDaQuery(req.query);
    const lista = await movimentacoes.listar(periodo);
    res.json({ periodo, ...financeiro.calcularResumo(lista) });
}));

router.get('/categorias', rota(async (req, res) => {
    const periodo = periodoDaQuery(req.query);
    const lista = await movimentacoes.listar(periodo);
    const categorias = financeiro.despesasPorCategoria(lista);
    const totalDespesas = categorias.reduce((s, c) => s + c.total, 0);
    res.json({ periodo, totalDespesas: Math.round(totalDespesas * 100) / 100, categorias });
}));

module.exports = router;
