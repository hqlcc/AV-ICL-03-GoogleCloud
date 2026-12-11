const TIPOS = ['RECEITA', 'DESPESA'];

const CATEGORIAS = [
    'ALIMENTACAO',
    'TRANSPORTE',
    'MORADIA',
    'SAUDE',
    'EDUCACAO',
    'LAZER',
    'SALARIO',
    'INVESTIMENTOS',
    'OUTROS'
];

const COLECAO = process.env.FIRESTORE_COLLECTION || 'movimentacoes';

module.exports = { TIPOS, CATEGORIAS, COLECAO };
