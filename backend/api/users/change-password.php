<?php
/**
 * POST /api/users/change-password.php
 * Change user password
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Validation
    $required = ['user_id', 'current_password', 'new_password', 'confirm_password'];
    foreach ($required as $field) {
        if (!isset($data[$field]) || empty($data[$field])) {
            ApiResponse::badRequest("Missing required field: $field");
        }
    }
    
    $user_id = (int)$data['user_id'];
    $current_password = $data['current_password'];
    $new_password = $data['new_password'];
    $confirm_password = $data['confirm_password'];
    
    // Validate password match
    if ($new_password !== $confirm_password) {
        ApiResponse::badRequest("New passwords do not match");
    }
    
    // Validate password length
    if (strlen($new_password) < 6) {
        ApiResponse::badRequest("New password must be at least 6 characters long");
    }
    
    // Fetch user
    $stmt = $conn->prepare("SELECT id, password FROM users WHERE id = ?");
    $stmt->execute([$user_id]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        ApiResponse::notFound("User not found");
    }
    
    // Verify current password
    if (!password_verify($current_password, $user['password'])) {
        ApiResponse::unauthorized("Current password is incorrect");
    }
    
    // Hash and Update password
    $hashedPassword = password_hash($new_password, PASSWORD_BCRYPT);
    
    $updateStmt = $conn->prepare("UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?");
    
    if ($updateStmt->execute([$hashedPassword, $user_id])) {
        ApiResponse::success(
            ['user_id' => $user_id],
            "Password changed successfully"
        );
    } else {
        ApiResponse::serverError("Failed to change password");
    }
    
} catch (PDOException $e) {
    error_log("Database error in change-password.php: " . $e->getMessage());
    ApiResponse::serverError("Database error during password update");
} catch (Exception $e) {
    error_log("Error in change-password.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>