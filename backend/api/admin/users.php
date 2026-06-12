<?php
/**
 * GET /api/admin/users.php
 * Get all users for admin management
 * 
 * Required Parameters:
 *   - admin_id (GET): Admin user ID
 * 
 * Optional Parameters:
 *   - role (GET): Filter by role (user or admin)
 *   - status (GET): Filter by status (active, inactive, blocked)
 *   - limit (GET): Number of results (default: 50, max: 100)
 *   - offset (GET): Offset for pagination (default: 0)
 * 
 * Response: Array of user objects
 */

include_once __DIR__ . '/../init.php';

try {
    $admin_id = $_GET['admin_id'] ?? null;
    $role = $_GET['role'] ?? null;
    $status = $_GET['status'] ?? null;
    $limit = min((int)($_GET['limit'] ?? 50), 100);
    $offset = (int)($_GET['offset'] ?? 0);
    
    if (!$admin_id || !is_numeric($admin_id)) {
        ApiResponse::badRequest("Missing or invalid admin_id");
    }
    
    // Verify admin
    $stmt = $conn->prepare("SELECT role FROM users WHERE id = ?");
    $stmt->execute([(int)$admin_id]);
    $admin = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$admin || $admin['role'] !== 'admin') {
        ApiResponse::forbidden("Unauthorized");
    }
    
    // Build query
    $query = "SELECT id, name, email, phone, role, status, created_at, last_login FROM users WHERE 1=1";
    $params = [];
    
    if ($role && in_array($role, ['user', 'admin'])) {
        $query .= " AND role = ?";
        $params[] = $role;
    }
    
    if ($status && in_array($status, ['active', 'inactive', 'blocked'])) {
        $query .= " AND status = ?";
        $params[] = $status;
    }
    
    $query .= " ORDER BY created_at DESC LIMIT " . $limit . " OFFSET " . $offset;
    
    $stmt = $conn->prepare($query);
    $stmt->execute($params);
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $countQuery = "SELECT COUNT(*) as total FROM users WHERE 1=1";
    $countParams = [];
    
    if ($role && in_array($role, ['user', 'admin'])) {
        $countQuery .= " AND role = ?";
        $countParams[] = $role;
    }
    
    if ($status && in_array($status, ['active', 'inactive', 'blocked'])) {
        $countQuery .= " AND status = ?";
        $countParams[] = $status;
    }
    
    $countStmt = $conn->prepare($countQuery);
    $countStmt->execute($countParams);
    $count = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Type cast
    foreach ($users as &$user) {
        $user['id'] = (int)$user['id'];
    }
    
    ApiResponse::success([
        'users' => $users,
        'total' => (int)$count,
        'limit' => $limit,
        'offset' => $offset,
        'has_more' => ($offset + $limit) < $count
    ], "Users retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in users.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve users");
} catch (Exception $e) {
    error_log("Error in users.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
