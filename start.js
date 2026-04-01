const concurrently = require('concurrently');

concurrently([
    { command: 'npm:dev', name: 'FRONTEND', prefixColor: 'blue' },
    { command: 'node server/server.js', name: 'BACKEND', prefixColor: 'green' }
], {
    prefix: 'name',
    killOthers: ['failure', 'success'],
    restartTries: 3,
});
