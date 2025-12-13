const admin = require('firebase-admin');
const serviceAccount = require('./firebase-service-account.json');

// Initialize Firebase Admin
admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: 'urbanprox-7aa0d'
});

// Export auth instance
const auth = admin.auth();

module.exports = { admin, auth };
