const { initializeApp, applicationDefault, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

let db = null;

/**
 * Inicializa o Firebase Admin usando Application Default Credentials:
 * - No Cloud Run: a conta de serviço do serviço (sem arquivo de chave).
 * - Localmente: `gcloud auth application-default login` ou a variável
 *   GOOGLE_APPLICATION_CREDENTIALS apontando para um JSON de conta de serviço.
 */
function obterFirestore() {
    if (db) return db;

    if (!getApps().length) {
        initializeApp({
            credential: applicationDefault(),
            projectId: process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT
        });
    }

    const databaseId = process.env.FIRESTORE_DATABASE_ID;
    db = databaseId ? getFirestore(databaseId) : getFirestore();
    return db;
}

module.exports = { obterFirestore };
