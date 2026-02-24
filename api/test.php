<?php
// ================================================
// test.php — Run this FIRST to diagnose the issue
// Visit: http://localhost/medieval_calendar/api/test.php
// ================================================
header('Content-Type: application/json; charset=utf-8');

$results = [];

// 1. PHP is working
$results['php_version'] = phpversion();

// 2. Check if config.php exists
$configPath = __DIR__ . '/config.php';
$results['config_file_exists'] = file_exists($configPath);

// 3. Try loading the config and connecting to DB
if ($results['config_file_exists']) {
    require_once $configPath;
    try {
        $pdo = getDB();
        $results['db_connected'] = true;

        // 4. Check if the quests table exists
        $stmt = $pdo->query("SHOW TABLES LIKE 'quests'");
        $results['quests_table_exists'] = ($stmt->rowCount() > 0);

        // 5. Count rows
        if ($results['quests_table_exists']) {
            $stmt = $pdo->query("SELECT COUNT(*) as total FROM quests");
            $results['quest_count'] = (int) $stmt->fetchColumn();
        }

    } catch (Exception $e) {
        $results['db_connected'] = false;
        $results['db_error']     = $e->getMessage();
    }
} else {
    $results['db_connected'] = false;
    $results['db_error']     = 'config.php not found at: ' . $configPath;
}

// 6. Check request method & headers
$results['request_method']  = $_SERVER['REQUEST_METHOD'];
$results['content_type']    = $_SERVER['CONTENT_TYPE'] ?? 'not set';
$results['api_url_to_use']  = 'http://' . $_SERVER['HTTP_HOST'] . '/medieval_calendar/api/quests.php';

echo json_encode([
    'status'  => 'diagnostic_ok',
    'results' => $results
], JSON_PRETTY_PRINT);