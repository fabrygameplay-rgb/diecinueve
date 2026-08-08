const mysql = require("mysql2");

const connection = mysql.createConnection({
    host: "127.0.0.1",
    user: "root",
    password: "fabrizio0",
    database: "PetWatch1",
    port: 3306
});

connection.connect((err) => {
    if (err) {
        console.error("MySQL ERROR:", err.message);
        return;
    }

    console.log("MySQL connected");
});

module.exports = connection;