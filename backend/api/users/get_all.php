<?php
/**
 * GET /api/users/get_all.php
 * Fetch all users (Admin only)
 *
 * Required Parameters:
 *   - admin_id (GET): The ID of the user making the request (must be admin)
 */

include_once __DIR__ . '/../init.php';

try {
    $admin_id = $_GET['admin_id'] ?? null;

    if (!$admin_id || !is_numeric($admin_id)) {
        ApiResponse::badRequest("Missing or invalid admin_id");
    }

    // Verify requester is admin
    $stmt = $conn->prepare("SELECT role FROM users WHERE id = ?");
    $stmt->execute([(int)$admin_id]);
    $admin = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$admin || $admin['role'] !== 'admin') {
        ApiResponse::forbidden("Unauthorized access");
    }

    // Fetch all users
    $stmt = $conn->prepare("
        SELECT id, name, email, role, status, created_at 
        FROM users 
        ORDER BY created_at DESC
    ");
    $stmt->execute();
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Type cast
    foreach ($users as &$user) {
        $user['id'] = (int)$user['id'];
    }

    ApiResponse::success($users, "Users retrieved successfully");

} catch (Exception $e) {
    error_log("Error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("Server error");
}
?>
