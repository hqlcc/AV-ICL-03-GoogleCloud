require('dotenv').config();

const app = require('./app');

// O Cloud Run informa a porta pela variável PORT (padrão 8080).
const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
    console.log(`API de Finanças Pessoais rodando na porta ${PORT}`);
    if (process.env.USE_MEMORY_DB === 'true') {
        console.log('Atenção: usando banco em memória (USE_MEMORY_DB=true). Os dados não são persistidos.');
    }
});
