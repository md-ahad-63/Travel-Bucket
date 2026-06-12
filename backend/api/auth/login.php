<?php
error_reporting(E_ALL);
ini_set('display_errors', 0);

include_once __DIR__ . '/../init.php';

$data = json_decode(file_get_contents("php://input"));

if (!$data || !isset($data->email) || !isset($data->password)) {
    ApiResponse::badRequest("Missing required fields: email and password are required");
}

try {
    $stmt = $conn->prepare("SELECT * FROM users WHERE email = ?");
    $stmt->execute([$data->email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user && password_verify($data->password, $user['password'])) {
        if (isset($user['status']) && $user['status'] === 'blocked') {
            ApiResponse::forbidden("Your account has been blocked by an administrator.");
        }

        // Update last login
        $updateStmt = $conn->prepare("UPDATE users SET last_login = NOW() WHERE id = ?");
        $updateStmt->execute([$user['id']]);

        ApiResponse::success([
            "user" => [
                "id" => (int)$user['id'],
                "name" => $user['name'],
                "email" => $user['email'],
                "role" => $user['role'] ?? 'user',
                "status" => $user['status'] ?? 'active',
                "profile_pic" => $user['profile_pic'] ?? null
            ]
        ], "Login successful");
    } else {
        ApiResponse::unauthorized("Invalid email or password");
    }
} catch (PDOException $e) {
    error_log("Login error: " . $e->getMessage());
    ApiResponse::serverError("Database error during login");
}
?>