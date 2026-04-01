const mysql = require('mysql2');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root', // PROFESSOR: Change this if your MySQL user is different
    password: '', // PROFESSOR: Add your MySQL password here if you have one
    database: 'lingua_master',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool.promise();
