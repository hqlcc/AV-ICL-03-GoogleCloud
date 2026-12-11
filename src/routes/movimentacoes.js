const { Router } = require('express');
const service = require('../services/movimentacoesService');
const { periodoDaQuery, rota } = require('../util');

const router = Router();

// GET /api/movimentacoes?mes=&ano=&dataInicio=&dataFim=&tipo=&categoria=
router.get('/', rota(async (req, res) => {
    const { dataInicio, dataFim } = periodoDaQuery(req.query);
    const lista = await service.listar({
        dataInicio,
        dataFim,
        tipo: req.query.tipo,
        categoria: req.query.categoria
    });
    res.json({ total: lista.length, movimentacoes: lista });
}));

router.get('/:id', rota(async (req, res) => {
    res.json(await service.buscar(req.params.id));
}));

router.post('/', rota(async (req, res) => {
    const mov = await service.criar(req.body);
    res.status(201).location(`${req.baseUrl}/${mov.id}`).json(mov);
}));

router.put('/:id', rota(async (req, res) => {
    res.json(await service.atualizar(req.params.id, req.body));
}));

router.delete('/:id', rota(async (req, res) => {
    await service.excluir(req.params.id);
    res.status(204).end();
}));

module.exports = router;
