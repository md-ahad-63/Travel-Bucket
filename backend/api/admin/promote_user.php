<?php
/**
 * POST /api/admin/promote_user.php
 * Change user role (promote to admin or demote to user) - Admin only
 * 
 * Required JSON Body:
 *   - admin_id: Admin user ID
 *   - target_user_id: User ID to promote/demote
 *   - role: 'user' or 'admin'
 * 
 * Response: Updated user object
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
        ApiResponse::forbidden("Only admins can change user roles");
    }
    
    // Validate input
    $target_user_id = (int)($data['target_user_id'] ?? 0);
    if (!$target_user_id) {
        ApiResponse::badRequest("Missing target_user_id");
    }
    
    if (!isset($data['role']) || !in_array($data['role'], ['user', 'admin'])) {
        ApiResponse::badRequest("Invalid role. Use 'user' or 'admin'");
    }
    
    // Prevent admin from removing their own admin status
    if ($target_user_id === $admin_id && $data['role'] === 'user') {
        ApiResponse::badRequest("Cannot remove your own admin status");
    }
    
    // Check if user exists
    $userStmt = $conn->prepare("SELECT id, role FROM users WHERE id = ?");
    $userStmt->execute([$target_user_id]);
    $targetUser = $userStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$targetUser) {
        ApiResponse::notFound("User not found");
    }
    
    // If role is already what we're setting, no change needed
    if ($targetUser['role'] === $data['role']) {
        ApiResponse::success(
            array_merge($targetUser, ["id" => (int)$targetUser['id']]),
            "User role already set"
        );
        return;
    }
    
    // Update user role
    $updateStmt = $conn->prepare("
        UPDATE users SET role = ?, updated_at = NOW() WHERE id = ?
    ");
    
    if ($updateStmt->execute([$data['role'], $target_user_id])) {
        // Fetch updated user
        $fetchStmt = $conn->prepare("
            SELECT id, name, email, phone, role, status, created_at, last_login
            FROM users WHERE id = ?
        ");
        $fetchStmt->execute([$target_user_id]);
        $updatedUser = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        if ($updatedUser) {
            $updatedUser['id'] = (int)$updatedUser['id'];
            $action = $data['role'] === 'admin' ? 'promoted to admin' : 'demoted to user';
            ApiResponse::success($updatedUser, "User $action successfully!");
        } else {
            ApiResponse::success(["id" => $target_user_id], "User role updated!");
        }
    } else {
        $errors = $updateStmt->errorInfo();
        error_log("DB Error in promote_user.php: " . json_encode($errors));
        ApiResponse::serverError("Failed to update user role", "Database error");
    }
    
} catch (Exception $e) {
    error_log("Exception in promote_user.php: " . $e->getMessage());
    ApiResponse::serverError("Server error", substr($e->getMessage(), 0, 100));
}
?>
