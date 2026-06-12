<?php
include_once __DIR__ . '/../init.php';

$data = json_decode(file_get_contents("php://input"));

if (!$data || !isset($data->name) || !isset($data->email) || !isset($data->password)) {
    ApiResponse::badRequest("Missing required fields: name, email, and password are required");
}

// Validate email
if (!filter_var($data->email, FILTER_VALIDATE_EMAIL)) {
    ApiResponse::badRequest("Invalid email format");
}

// Validate password length
if (strlen($data->password) < 6) {
    ApiResponse::badRequest("Password must be at least 6 characters long");
}

// Check existing user
try {
    $check = $conn->prepare("SELECT id FROM users WHERE email = ?");
    $check->execute([$data->email]);
    if ($check->rowCount() > 0) {
        ApiResponse::badRequest("Email already exists");
    }

    // Insert new user
    $hashed_password = password_hash($data->password, PASSWORD_BCRYPT);
    $stmt = $conn->prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)");

    if ($stmt->execute([$data->name, $data->email, $hashed_password])) {
        $userId = $conn->lastInsertId();
        
        // Also create initial statistics for the user
        $statsStmt = $conn->prepare("INSERT INTO travel_statistics (user_id) VALUES (?)");
        $statsStmt->execute([$userId]);

        ApiResponse::success([
            "user" => [
                "id" => $userId,
                "name" => $data->name,
                "email" => $data->email,
                "profile_pic" => null,
                "role" => "user"
            ]
        ], "Registration successful");
    } else {
        ApiResponse::serverError("Registration failed", "Insert query failed");
    }
} catch (PDOException $e) {
    error_log("Registration error: " . $e->getMessage());
    ApiResponse::serverError("Database error during registration", substr($e->getMessage(), 0, 80));
}
?>