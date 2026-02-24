<?php
// ========================
// Database Configuration
// ========================
// Adjust these values to match your WAMP setup
define('DB_HOST',     'localhost');
define('DB_USER',     'root');       // default WAMP user
define('DB_PASS',     '');           // default WAMP password (empty)
define('DB_NAME',     'medieval_calendar');
define('DB_CHARSET',  'utf8mb4');

// ========================
// Create PDO Connection
// ========================
function getDB(): PDO {
    static $pdo = null;

    if ($pdo === null) {
        $dsn = "mysql:host=" . DB_HOST
             . ";dbname=" . DB_NAME
             . ";charset=" . DB_CHARSET;

        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];

        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'error'   => 'Database connection failed: ' . $e->getMessage()
            ]);
            exit;
        }
    }

    return $pdo;
}