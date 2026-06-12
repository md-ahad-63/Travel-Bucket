<?php
/**
 * DELETE /api/admin/delete_user.php
 * Delete a user account (Admin only)
 * 
 * Required JSON Body:
 *   - admin_id: Admin user ID
 *   - target_user_id: User ID to delete
 * 
 * Response: Success message
 */

require_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Verify admin
    $admin_id = (int)($data['admin_id'] ?? 0);
    if (!$admin_id) {
        ApiResponse::badRequest("Missing admin_id");
    }
    
    $adminStmt = $conn->prepare("SELECT role FROM users WHERE id = ?");
    $adminStmt->execute([$admin_id]);
    $admin = $adminStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$admin || $admin['role'] !== 'admin') {
        ApiResponse::forbidden("Only admins can delete users");
    }
    
    // Get target user
    $target_user_id = (int)($data['target_user_id'] ?? 0);
    if (!$target_user_id) {
        ApiResponse::badRequest("Missing target_user_id");
    }
    
    // Prevent admin from deleting themselves
    if ($target_user_id === $admin_id) {
        ApiResponse::badRequest("Cannot delete your own account");
    }
    
    // Check if user exists
    $userStmt = $conn->prepare("SELECT id, role FROM users WHERE id = ?");
    $userStmt->execute([$target_user_id]);
    $targetUser = $userStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$targetUser) {
        ApiResponse::notFound("User not found");
    }
    
    // Delete user (cascade delete should handle related data)
    $deleteStmt = $conn->prepare("DELETE FROM users WHERE id = ?");
    
    if ($deleteStmt->execute([$target_user_id])) {
        ApiResponse::success(["id" => $target_user_id], "User deleted successfully!");
    } else {
        $errors = $deleteStmt->errorInfo();
        error_log("DB Error in delete_user.php: " . json_encode($errors));
        ApiResponse::serverError("Failed to delete user", "Database error");
    }
    
} catch (Exception $e) {
    error_log("Exception in delete_user.php: " . $e->getMessage());
    ApiResponse::serverError("Server error", substr($e->getMessage(), 0, 100));
}
?>
