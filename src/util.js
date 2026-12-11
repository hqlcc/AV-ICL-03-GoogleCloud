class HttpError extends Error {
    constructor(status, mensagem, detalhes) {
        super(mensagem);
        this.status = status;
        this.detalhes = detalhes;
    }
}

/** Data de hoje (AAAA-MM-DD) no fuso de São Paulo. */
function hoje() {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: process.env.TZ_APP || 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(new Date());
}

function dataValida(texto) {
    if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
    const [a, m, d] = texto.split('-').map(Number);
    const data = new Date(Date.UTC(a, m - 1, d));
    return data.getUTCFullYear() === a && data.getUTCMonth() === m - 1 && data.getUTCDate() === d;
}

/**
 * Converte ?mes=&ano= (ou ?dataInicio=&dataFim=) em um intervalo de datas.
 * Se exigir=true, mes e ano são obrigatórios.
 */
function periodoDaQuery(query, { exigir = false } = {}) {
    const { mes, ano, dataInicio, dataFim } = query;

    if (mes !== undefined || ano !== undefined || exigir) {
        const m = Number(mes);
        const a = Number(ano);
        if (ano !== undefined && mes === undefined && !exigir) {
            if (!Number.isInteger(a) || a < 1900 || a > 2999) {
                throw new HttpError(400, 'Parâmetro "ano" inválido');
            }
            return { dataInicio: `${a}-01-01`, dataFim: `${a}-12-31`, ano: a };
        }
        if (!Number.isInteger(m) || m < 1 || m > 12) {
            throw new HttpError(400, 'Parâmetro "mes" inválido (use 1 a 12)');
        }
        if (!Number.isInteger(a) || a < 1900 || a > 2999) {
            throw new HttpError(400, 'Parâmetro "ano" inválido');
        }
        const mm = String(m).padStart(2, '0');
        const ultimoDia = new Date(Date.UTC(a, m, 0)).getUTCDate();
        return { dataInicio: `${a}-${mm}-01`, dataFim: `${a}-${mm}-${ultimoDia}`, mes: m, ano: a };
    }

    if (dataInicio !== undefined && !dataValida(dataInicio)) {
        throw new HttpError(400, 'Parâmetro "dataInicio" inválido (use AAAA-MM-DD)');
    }
    if (dataFim !== undefined && !dataValida(dataFim)) {
        throw new HttpError(400, 'Parâmetro "dataFim" inválido (use AAAA-MM-DD)');
    }
    return { dataInicio, dataFim };
}

function arredondar(valor) {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/** Remove acentos e coloca em maiúsculas: "Alimentação" -> "ALIMENTACAO". */
function normalizarCodigo(texto) {
    return String(texto)
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .trim()
        .toUpperCase();
}

/** Encapsula handlers assíncronos para que erros cheguem ao middleware de erro. */
const rota = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { HttpError, hoje, dataValida, periodoDaQuery, arredondar, normalizarCodigo, rota };
