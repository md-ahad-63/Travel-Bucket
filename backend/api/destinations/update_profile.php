<?php  
/**
 * PUT /api/destinations/update_profile.php
 * Update user profile (name, email, password)
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"));

    if (!$data || empty($data->user_id) || empty($data->name) || empty($data->email)) {
        ApiResponse::badRequest("Missing required fields: user_id, name, email");
    }

    if (!empty($data->new_password)) {
        $hashed = password_hash($data->new_password, PASSWORD_BCRYPT);
        $stmt = $conn->prepare(
            "UPDATE users SET name = ?, email = ?, password = ? WHERE id = ?"
        );
        $success = $stmt->execute([$data->name, $data->email, $hashed, $data->user_id]);
    } else {
        $stmt = $conn->prepare(
            "UPDATE users SET name = ?, email = ? WHERE id = ?"
        );
        $success = $stmt->execute([$data->name, $data->email, $data->user_id]);
    }

    if ($success) {
        if ($stmt->rowCount() > 0) {
            ApiResponse::success(null, "Profile updated");
        } else {
            ApiResponse::success(null, "Nothing changed");
        }
    } else {
        ApiResponse::serverError("Failed to update profile");
    }
} catch (Exception $e) {
    error_log("Error in update_profile.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
