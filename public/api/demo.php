<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit(0); }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$body    = json_decode(file_get_contents('php://input'), true);
$name    = isset($body['name'])        ? trim($body['name'])        : '';
$phone   = isset($body['phone'])       ? trim($body['phone'])       : '';
$program = isset($body['program'])     ? trim($body['program'])     : '';
$progId  = isset($body['programId'])   ? trim($body['programId'])   : '';

if ($name === '' || $phone === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Full name and phone number are required.']);
    exit;
}

// ── Save to database ──────────────────────────────────────────────────────────
require_once __DIR__ . '/../config.php';

$dbSaved = false;
try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
        DB_USER,
        DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
    $stmt = $pdo->prepare(
        "INSERT INTO enquiries (name, phone, email, city, program, message, source)
         VALUES (?, ?, '', '', ?, 'Demo request via Courses page', 'demo-request')"
    );
    $stmt->execute([$name, $phone, $program]);
    $dbSaved = true;
} catch (Exception $e) {
    error_log("demo.php: DB insert failed — " . $e->getMessage());
}

// ── Send email ────────────────────────────────────────────────────────────────
$to      = 'indianabacusblr@gmail.com';
$subject = "Demo Request — {$program} | Rabbi Global Academy";

$scheme  = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$rawHost = $_SERVER['HTTP_HOST'] ?? 'rabbiglobalacademy.com';
$host    = preg_replace('/[^a-zA-Z0-9.\-]/', '', strtok($rawHost, ':'));
if ($host === '') { $host = 'rabbiglobalacademy.com'; }

$mailBody = "A new demo request has been submitted via the Rabbi Global Academy website.\n\n"
          . "════════════════════════════════\n"
          . "  PROGRAM REQUESTED\n"
          . "════════════════════════════════\n"
          . "  {$program}\n\n"
          . "════════════════════════════════\n"
          . "  CONTACT DETAILS\n"
          . "════════════════════════════════\n"
          . "  Name  : {$name}\n"
          . "  Phone : {$phone}\n\n"
          . "════════════════════════════════\n"
          . "  Submitted : " . date('d M Y, h:i A') . " IST\n"
          . "  Source    : Courses Offered page → Request Demo\n"
          . "════════════════════════════════\n\n"
          . "Please follow up with the lead as soon as possible.\n";

$headers  = "From: website@{$host}\r\n";
$headers .= "X-Mailer: PHP/" . phpversion();

$sent = mail($to, $subject, $mailBody, $headers);

if (!$sent) {
    error_log("demo.php: mail() failed for demo request from {$name} ({$phone})" . ($dbSaved ? " — saved to DB" : " — DB save also failed"));
}

if (!$dbSaved && !$sent) {
    http_response_code(500);
    echo json_encode(['error' => 'Could not save your request. Please call us directly or try again later.']);
    exit;
}

echo json_encode(['success' => true]);
