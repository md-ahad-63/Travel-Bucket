<?php
/**
 * POST /api/users/toggle_status.php
 * Block or unblock a user (Admin only)
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);

    if (!isset($data['admin_id']) || !isset($data['target_user_id']) || !isset($data['status'])) {
        ApiResponse::badRequest("Missing required fields: admin_id, target_user_id, status");
    }

    $admin_id = (int)$data['admin_id'];
    $target_user_id = (int)$data['target_user_id'];
    $status = $data['status'];

    // Verify requester is admin
    $stmt = $conn->prepare("SELECT role FROM users WHERE id = ?");
    $stmt->execute([$admin_id]);
    $admin = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$admin || $admin['role'] !== 'admin') {
        ApiResponse::forbidden("Unauthorized access");
    }

    // Update target user status
    $stmt = $conn->prepare("UPDATE users SET status = ? WHERE id = ?");
    if ($stmt->execute([$status, $target_user_id])) {
        ApiResponse::success(
            ["target_user_id" => $target_user_id, "status" => $status],
            "User status updated to " . $status
        );
    } else {
        ApiResponse::serverError("Failed to update status");
    }

} catch (Exception $e) {
    error_log("Error in toggle_status.php: " . $e->getMessage());
    ApiResponse::serverError("Server error");
}
?>
