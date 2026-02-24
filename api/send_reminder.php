<?php
ini_set('display_errors', 0);
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

require_once __DIR__ . '/config.php';

function respond(array $data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['success' => false, 'error' => 'Method not allowed'], 405);
}

$body     = json_decode(file_get_contents('php://input'), true);
$questId  = (int)($body['quest_id'] ?? 0);
$to       = trim($body['email'] ?? '');

if (!$questId || !$to) {
    respond(['success' => false, 'error' => 'quest_id and email are required'], 400);
}

// Fetch the quest from DB
$pdo  = getDB();
$stmt = $pdo->prepare("SELECT * FROM quests WHERE id = :id");
$stmt->execute([':id' => $questId]);
$quest = $stmt->fetch();

if (!$quest) {
    respond(['success' => false, 'error' => 'Quest not found'], 404);
}

// Prevent duplicate emails (track in DB)
$check = $pdo->prepare("SELECT id FROM reminders_sent WHERE quest_id = :id");
$check->execute([':id' => $questId]);
if ($check->fetch()) {
    respond(['success' => true, 'message' => 'Reminder already sent']);
}

// Mark as sent BEFORE sending (avoid race condition)
$pdo->prepare("INSERT INTO reminders_sent (quest_id) VALUES (:id)")
    ->execute([':id' => $questId]);

// Build the email
$subject = "⚔️ Quest Reminder: {$quest['title']}";
$message = "
<html>
<body style='font-family: Georgia, serif; background:#1a0a2e; color:#f0e6d3; padding:30px;'>
    <h2 style='color:#d4af37;'>⚔️ Your Quest Begins Soon!</h2>
    <p>Noble adventurer, your quest <strong>{$quest['title']}</strong> starts in <strong>10 minutes</strong>.</p>
    <table style='margin-top:20px;'>
        <tr><td style='opacity:0.7;padding-right:15px;'>📅 Date</td><td>{$quest['date']}</td></tr>
        <tr><td style='opacity:0.7;padding-right:15px;'>⏰ Time</td><td>{$quest['time']}</td></tr>
        <tr><td style='opacity:0.7;padding-right:15px;'>🏷️ Type</td><td>{$quest['type']}</td></tr>
    </table>
    <p style='margin-top:30px; opacity:0.6; font-size:0.85rem;'>Medieval Dream Calendar</p>
</body>
</html>
";

$headers  = "MIME-Version: 1.0\r\n";
$headers .= "Content-Type: text/html; charset=UTF-8\r\n";
$headers .= "From: Medieval Calendar <noreply@yourdomain.com>\r\n";

$sent = mail($to, $subject, $message, $headers);

respond(['success' => $sent, 'message' => $sent ? 'Reminder sent!' : 'mail() failed']);