<?php
// Shared API initialization for CORS and JSON response headers.

// 1. Handle CORS first, as early as possible
$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : "http://localhost:3000";

// Allow specific origin or fallback to localhost:3000
header("Access-Control-Allow-Origin: $origin");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE, PATCH");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Origin, Accept");
header('Content-Type: application/json; charset=utf-8');

// 2. Handle preflight (OPTIONS) request
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit;
}

// 3. Error reporting for development (disable display_errors in production)
error_reporting(E_ALL);
ini_set('display_errors', 1); // Set to 1 for debugging, 0 for production

// 4. Include core utilities
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';

// 5. Initialize database connection
try {
    $db = new Database();
    $conn = $db->getConnection();
    
    if (!$conn) {
        throw new Exception("Database connection failed");
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false, 
        "message" => "Server initialization error: " . $e->getMessage()
    ]);
    exit;
}
?>