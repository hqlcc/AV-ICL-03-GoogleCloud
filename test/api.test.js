process.env.USE_MEMORY_DB = 'true';
process.env.GEMINI_API_KEY = 'chave-de-teste';

const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const gemini = require('../src/gemini');
const repo = require('../src/repositories/memoriaRepository');
const app = require('../src/app');

let servidor;
let base;
let respostaGemini; // função (prompt) => texto, trocada em cada teste
let ultimoPrompt;

gemini.gerarConteudo = async (prompt) => {
    ultimoPrompt = prompt;
    return respostaGemini(prompt);
};

async function chamar(metodo, caminho, corpo) {
    const resp = await fetch(base + caminho, {
        method: metodo,
        headers: corpo ? { 'Content-Type': 'application/json' } : {},
        body: corpo ? JSON.stringify(corpo) : undefined
    });
    const texto = await resp.text();
    return { status: resp.status, corpo: texto ? JSON.parse(texto) : null };
}

before(async () => {
    await new Promise((ok) => { servidor = app.listen(0, ok); });
    base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());
beforeEach(() => {
    repo.limpar();
    respostaGemini = () => { throw new Error('Gemini não deveria ser chamado'); };
});

async function semear() {
    const itens = [
        { descricao: 'Salário', tipo: 'RECEITA', valor: 5000, categoria: 'SALARIO', data: '2026-12-05' },
        { descricao: 'Aluguel', tipo: 'DESPESA', valor: 1500, categoria: 'MORADIA', data: '2026-12-06' },
        { descricao: 'Mercado', tipo: 'DESPESA', valor: 600.4, categoria: 'ALIMENTACAO', data: '2026-12-07' },
        { descricao: 'Pizzaria', tipo: 'DESPESA', valor: 120, categoria: 'ALIMENTACAO', data: '2026-12-08' },
        { descricao: 'Cinema', tipo: 'DESPESA', valor: 80.1, categoria: 'LAZER', data: '2026-11-20' }
    ];
    for (const i of itens) {
        const r = await chamar('POST', '/api/movimentacoes', i);
        assert.equal(r.status, 201);
    }
}

test('CRUD completo de movimentação', async () => {
    const criado = await chamar('POST', '/api/movimentacoes', {
        descricao: 'Jantar', tipo: 'despesa', valor: '150,00', categoria: 'Alimentação', data: '2026-12-09'
    });
    assert.equal(criado.status, 201);
    assert.equal(criado.corpo.tipo, 'DESPESA');
    assert.equal(criado.corpo.categoria, 'ALIMENTACAO');
    assert.equal(criado.corpo.valor, 150);
    const id = criado.corpo.id;

    const lido = await chamar('GET', `/api/movimentacoes/${id}`);
    assert.equal(lido.status, 200);
    assert.equal(lido.corpo.descricao, 'Jantar');

    const atualizado = await chamar('PUT', `/api/movimentacoes/${id}`, { valor: 175.5 });
    assert.equal(atualizado.status, 200);
    assert.equal(atualizado.corpo.valor, 175.5);
    assert.equal(atualizado.corpo.descricao, 'Jantar');

    const lista = await chamar('GET', '/api/movimentacoes');
    assert.equal(lista.corpo.total, 1);

    assert.equal((await chamar('DELETE', `/api/movimentacoes/${id}`)).status, 204);
    assert.equal((await chamar('GET', `/api/movimentacoes/${id}`)).status, 404);
    assert.equal((await chamar('DELETE', `/api/movimentacoes/${id}`)).status, 404);
});

test('validação rejeita dados inválidos', async () => {
    const r = await chamar('POST', '/api/movimentacoes', { tipo: 'XYZ', valor: -5, categoria: 'FOO', data: '2026-02-30' });
    assert.equal(r.status, 400);
    assert.equal(r.corpo.detalhes.length, 5);

    const put = await chamar('PUT', '/api/movimentacoes/qualquer', {});
    assert.equal(put.status, 400);
});

test('filtros por mês, tipo e categoria', async () => {
    await semear();
    assert.equal((await chamar('GET', '/api/movimentacoes?mes=12&ano=2026')).corpo.total, 4);
    assert.equal((await chamar('GET', '/api/movimentacoes?tipo=DESPESA')).corpo.total, 4);
    assert.equal((await chamar('GET', '/api/movimentacoes?categoria=ALIMENTACAO')).corpo.total, 2);
    assert.equal((await chamar('GET', '/api/movimentacoes?mes=13&ano=2026')).status, 400);
});

test('saldo, resumo e categorias', async () => {
    await semear();
    const saldo = await chamar('GET', '/api/financeiro/saldo');
    assert.equal(saldo.corpo.saldo, 2699.5);

    const resumo = await chamar('GET', '/api/financeiro/resumo?mes=12&ano=2026');
    assert.equal(resumo.corpo.totalReceitas, 5000);
    assert.equal(resumo.corpo.totalDespesas, 2220.4);
    assert.equal(resumo.corpo.saldo, 2779.6);

    const cat = await chamar('GET', '/api/financeiro/categorias?mes=12&ano=2026');
    assert.deepEqual(cat.corpo.categorias.map((c) => c.categoria), ['MORADIA', 'ALIMENTACAO']);
    assert.equal(cat.corpo.categorias[1].total, 720.4);
});

test('classificar: resposta válida do Gemini (mesmo com Markdown)', async () => {
    respostaGemini = () => '```json\n{"tipo":"DESPESA","valor":120,"categoria":"alimentacao","descricao":"Pagamento em pizzaria","data":"2026-12-10"}\n```';
    const r = await chamar('POST', '/api/ia/classificar', { descricao: 'Paguei 120 reais em uma pizzaria' });
    assert.equal(r.status, 200);
    assert.deepEqual(r.corpo, { tipo: 'DESPESA', valor: 120, categoria: 'ALIMENTACAO', descricao: 'Pagamento em pizzaria', data: '2026-12-10' });
    assert.match(ultimoPrompt, /Paguei 120 reais em uma pizzaria/);
    assert.equal((await chamar('GET', '/api/movimentacoes')).corpo.total, 0, 'não deve cadastrar');
});

test('classificar com ?salvar=true cadastra a movimentação', async () => {
    respostaGemini = () => '{"tipo":"DESPESA","valor":150,"categoria":"ALIMENTACAO","descricao":"Restaurante","data":"2026-12-09"}';
    const r = await chamar('POST', '/api/ia/classificar?salvar=true', { descricao: 'Paguei R$ 150,00 em um restaurante ontem' });
    assert.equal(r.status, 201);
    assert.ok(r.corpo.movimentacao.id);
    assert.equal((await chamar('GET', '/api/movimentacoes')).corpo.total, 1);
});

test('classificar: rejeita respostas inválidas do Gemini', async () => {
    respostaGemini = () => '{"tipo":"GASTO","valor":120,"categoria":"COMIDA","descricao":"x"}';
    let r = await chamar('POST', '/api/ia/classificar', { descricao: 'algo' });
    assert.equal(r.status, 422);

    respostaGemini = () => '{"tipo":"DESPESA","valor":null,"categoria":"OUTROS","descricao":"x"}';
    r = await chamar('POST', '/api/ia/classificar', { descricao: 'comprei algo' });
    assert.equal(r.status, 422);

    respostaGemini = () => 'não sei';
    r = await chamar('POST', '/api/ia/classificar', { descricao: 'algo' });
    assert.equal(r.status, 502);

    respostaGemini = () => { throw new Error('rede'); };
    r = await chamar('POST', '/api/ia/classificar', { descricao: 'algo' });
    assert.equal(r.status, 502);

    r = await chamar('POST', '/api/ia/classificar', {});
    assert.equal(r.status, 400);
});

test('analisar: envia totais calculados pelo backend e devolve a análise', async () => {
    await semear();
    respostaGemini = () => JSON.stringify({
        analise: 'Moradia é a maior despesa.',
        principaisCategorias: ['Moradia: R$ 1500'],
        gastosRelevantes: ['Aluguel'],
        comparacaoReceitasDespesas: 'Saldo positivo.',
        recomendacoes: ['Defina um teto para alimentação.', 123]
    });
    const r = await chamar('GET', '/api/ia/analisar?mes=12&ano=2026');
    assert.equal(r.status, 200);
    assert.equal(r.corpo.analise, 'Moradia é a maior despesa.');
    assert.deepEqual(r.corpo.recomendacoes, ['Defina um teto para alimentação.']);
    assert.equal(r.corpo.dados.saldo, 2779.6);
    assert.match(ultimoPrompt, /"totalDespesas": 2220.4/);
    assert.doesNotMatch(ultimoPrompt, /Cinema/, 'novembro não entra na análise de dezembro');
});

test('analisar: valida parâmetros e período vazio', async () => {
    assert.equal((await chamar('GET', '/api/ia/analisar')).status, 400);
    const r = await chamar('GET', '/api/ia/analisar?mes=1&ano=2020');
    assert.equal(r.status, 200);
    assert.match(r.corpo.analise, /Não há movimentações/);
});

test('JSON malformado e rota inexistente', async () => {
    const resp = await fetch(base + '/api/movimentacoes', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops'
    });
    assert.equal(resp.status, 400);
    assert.equal((await chamar('GET', '/nao-existe')).status, 404);
});
