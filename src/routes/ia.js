const { Router } = require('express');
const ia = require('../services/iaService');
const movimentacoes = require('../services/movimentacoesService');
const { periodoDaQuery, rota } = require('../util');

const router = Router();

// Rota de teste da integração (Etapa 5)
router.get('/teste', rota(async (req, res) => {
    const resposta = await ia.chamarGemini('Explique em poucas palavras o que é educação financeira.');
    res.json({ resposta });
}));

// POST /api/ia/classificar  { "descricao": "Paguei 120 reais em uma pizzaria" }
// Com ?salvar=true a movimentação classificada também é cadastrada no Firestore.
router.post('/classificar', rota(async (req, res) => {
    const resultado = await ia.classificar(req.body?.descricao);

    if (req.query.salvar === 'true') {
        const mov = await movimentacoes.criar(resultado);
        return res.status(201).json({ ...resultado, salvo: true, movimentacao: mov });
    }
    res.json(resultado);
}));

// GET /api/ia/analisar?mes=12&ano=2026
router.get('/analisar', rota(async (req, res) => {
    const periodo = periodoDaQuery(req.query, { exigir: true });
    res.json(await ia.analisar(periodo));
}));

module.exports = router;
