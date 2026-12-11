const express = require('express');
const { CATEGORIAS, TIPOS } = require('./constantes');

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => {
    res.json({
        servico: 'API de Finanças Pessoais',
        status: 'ok',
        endpoints: [
            'POST   /api/movimentacoes',
            'GET    /api/movimentacoes',
            'GET    /api/movimentacoes/:id',
            'PUT    /api/movimentacoes/:id',
            'DELETE /api/movimentacoes/:id',
            'GET    /api/financeiro/saldo',
            'GET    /api/financeiro/resumo',
            'GET    /api/financeiro/categorias',
            'GET    /api/ia/teste',
            'POST   /api/ia/classificar',
            'GET    /api/ia/analisar?mes=12&ano=2026'
        ],
        tipos: TIPOS,
        categorias: CATEGORIAS
    });
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/movimentacoes', require('./routes/movimentacoes'));
app.use('/api/financeiro', require('./routes/financeiro'));
app.use('/api/ia', require('./routes/ia'));

app.use((req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada' });
});

// Middleware de erros: devolve JSON com status adequado.
// eslint-disable-next-line no-unused-vars
app.use((erro, req, res, next) => {
    if (erro.type === 'entity.parse.failed') {
        return res.status(400).json({ erro: 'JSON inválido no corpo da requisição' });
    }
    const status = erro.status && erro.status >= 400 && erro.status < 600 ? erro.status : 500;
    if (status >= 500) console.error(erro);

    const corpo = { erro: status === 500 ? 'Erro interno do servidor' : erro.message };
    if (erro.detalhes) corpo.detalhes = erro.detalhes;
    res.status(status).json(corpo);
});

module.exports = app;
