<?php
// ========================
// Medieval Dream Calendar — Quests API
// ========================

// Always return JSON, never HTML error pages
ini_set('display_errors', 0);
error_reporting(E_ALL);

set_exception_handler(function(Throwable $e) {
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode(['success' => false, 'error' => $e->getMessage(), 'hint' => 'Exception in ' . basename($e->getFile()) . ' line ' . $e->getLine()]);
    exit;
});

set_error_handler(function(int $errno, string $errstr, string $errfile, int $errline) {
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode(['success' => false, 'error' => $errstr, 'hint' => basename($errfile) . ' line ' . $errline]);
    exit;
});

// Headers
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// Load config using absolute path
$configFile = __DIR__ . DIRECTORY_SEPARATOR . 'config.php';
if (!file_exists($configFile)) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error'   => 'config.php not found.',
        'hint'    => 'Expected at: ' . $configFile . ' — Make sure both files are in the same /api/ folder.'
    ]);
    exit;
}
require_once $configFile;

// Helpers
function respond(array $data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

function getBody(): array {
    $raw  = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

$pdo    = getDB();
$method = $_SERVER['REQUEST_METHOD'];

// GET
if ($method === 'GET') {
    $stmt = $pdo->query("SELECT id, title, DATE_FORMAT(date,'%Y-%m-%d') AS date, TIME_FORMAT(time,'%H:%i') AS time, type FROM quests ORDER BY date ASC, time ASC");
    respond(['success' => true, 'quests' => $stmt->fetchAll()]);
}

// POST
if ($method === 'POST') {
    $body  = getBody();
    $title = trim($body['title'] ?? '');
    $date  = trim($body['date']  ?? '');
    $time  = trim($body['time']  ?? '12:00');
    $type  = trim($body['type']  ?? 'adventure');

    if (!$title) respond(['success' => false, 'error' => 'Quest title is required.'], 400);
    if (!$date)  respond(['success' => false, 'error' => 'Quest date is required.'],  400);
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) respond(['success' => false, 'error' => 'Date must be YYYY-MM-DD. Got: "' . $date . '"'], 400);
    if (!preg_match('/^\d{2}:\d{2}$/', $time)) $time = '12:00';

    $validTypes = ['combat','social','adventure','magic'];
    if (!in_array($type, $validTypes, true)) $type = 'adventure';

    $stmt = $pdo->prepare("INSERT INTO quests (title, date, time, type) VALUES (:title, :date, :time, :type)");
    $stmt->execute([':title' => $title, ':date' => $date, ':time' => $time, ':type' => $type]);

    respond(['success' => true, 'quest' => ['id' => (int)$pdo->lastInsertId(), 'title' => $title, 'date' => $date, 'time' => $time, 'type' => $type]], 201);
}

// PUT
if ($method === 'PUT') {
    $body  = getBody();
    $id    = (int)($body['id']    ?? 0);
    $title = trim($body['title']  ?? '');
    $date  = trim($body['date']   ?? '');
    $time  = trim($body['time']   ?? '12:00');
    $type  = trim($body['type']   ?? 'adventure');

    if (!$id)    respond(['success' => false, 'error' => 'Quest ID is required.'],    400);
    if (!$title) respond(['success' => false, 'error' => 'Quest title is required.'], 400);
    if (!$date)  respond(['success' => false, 'error' => 'Quest date is required.'],  400);
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) respond(['success' => false, 'error' => 'Date must be YYYY-MM-DD. Got: "' . $date . '"'], 400);
    if (!preg_match('/^\d{2}:\d{2}$/', $time)) $time = '12:00';

    $validTypes = ['combat','social','adventure','magic'];
    if (!in_array($type, $validTypes, true)) $type = 'adventure';

    $stmt = $pdo->prepare("UPDATE quests SET title=:title, date=:date, time=:time, type=:type WHERE id=:id");
    $stmt->execute([':title' => $title, ':date' => $date, ':time' => $time, ':type' => $type, ':id' => $id]);

    respond(['success' => true, 'message' => 'Quest updated.']);
}

// DELETE
if ($method === 'DELETE') {
    $body = getBody();
    $id   = (int)($body['id'] ?? $_GET['id'] ?? 0);

    if (!$id) respond(['success' => false, 'error' => 'Quest ID is required.'], 400);

    $stmt = $pdo->prepare("DELETE FROM quests WHERE id=:id");
    $stmt->execute([':id' => $id]);

    if ($stmt->rowCount() === 0) respond(['success' => false, 'error' => 'Quest not found. ID: ' . $id], 404);
    respond(['success' => true, 'message' => 'Quest vanquished.']);
}

respond(['success' => false, 'error' => 'Method not allowed: ' . $method], 405);