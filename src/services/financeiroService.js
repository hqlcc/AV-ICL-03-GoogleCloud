const { arredondar } = require('../util');

/**
 * Todos os cálculos financeiros são feitos aqui, no backend.
 * O Gemini só recebe o resultado consolidado para interpretar.
 */

function calcularResumo(movimentacoes) {
    let totalReceitas = 0;
    let totalDespesas = 0;
    let qtdReceitas = 0;
    let qtdDespesas = 0;

    for (const m of movimentacoes) {
        if (m.tipo === 'RECEITA') {
            totalReceitas += m.valor;
            qtdReceitas++;
        } else if (m.tipo === 'DESPESA') {
            totalDespesas += m.valor;
            qtdDespesas++;
        }
    }

    return {
        totalReceitas: arredondar(totalReceitas),
        totalDespesas: arredondar(totalDespesas),
        saldo: arredondar(totalReceitas - totalDespesas),
        quantidadeReceitas: qtdReceitas,
        quantidadeDespesas: qtdDespesas,
        quantidadeMovimentacoes: movimentacoes.length
    };
}

/** Despesas agrupadas por categoria, da maior para a menor, com percentual do total. */
function despesasPorCategoria(movimentacoes) {
    const grupos = new Map();
    let total = 0;

    for (const m of movimentacoes) {
        if (m.tipo !== 'DESPESA') continue;
        const g = grupos.get(m.categoria) || { categoria: m.categoria, total: 0, quantidade: 0 };
        g.total += m.valor;
        g.quantidade++;
        grupos.set(m.categoria, g);
        total += m.valor;
    }

    return [...grupos.values()]
        .map((g) => ({
            categoria: g.categoria,
            total: arredondar(g.total),
            quantidade: g.quantidade,
            percentual: total > 0 ? arredondar((g.total / total) * 100) : 0
        }))
        .sort((a, b) => b.total - a.total);
}

/** As N maiores despesas do conjunto. */
function maioresDespesas(movimentacoes, n = 5) {
    return movimentacoes
        .filter((m) => m.tipo === 'DESPESA')
        .sort((a, b) => b.valor - a.valor)
        .slice(0, n)
        .map(({ descricao, valor, categoria, data }) => ({ descricao, valor, categoria, data }));
}

module.exports = { calcularResumo, despesasPorCategoria, maioresDespesas };
