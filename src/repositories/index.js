const usarMemoria = process.env.USE_MEMORY_DB === 'true';

module.exports = usarMemoria
    ? require('./memoriaRepository')
    : require('./firestoreRepository');
