<?php
/**
 * GET /api/notifications/get_all.php
 * Get all notifications for a user
 * 
 * Required Parameters:
 *   - user_id (GET): User ID
 * 
 * Optional Parameters:
 *   - limit (GET): Number of results (default: 50, max: 100)
 *   - offset (GET): Offset for pagination (default: 0)
 *   - is_read (GET): Filter by read status (0 or 1)
 * 
 * Response: Array of notification objects
 */

include_once __DIR__ . '/../init.php';

try {
    $user_id = $_GET['user_id'] ?? null;
    $is_read = $_GET['is_read'] ?? null;
    $limit = min((int)($_GET['limit'] ?? 50), 100);
    $offset = (int)($_GET['offset'] ?? 0);
    
    // Validation
    if (!$user_id || !is_numeric($user_id)) {
        ApiResponse::badRequest("Missing or invalid user_id parameter");
    }
    
    $user_id = (int)$user_id;
    
    // Verify user exists
    $checkStmt = $conn->prepare("SELECT id FROM users WHERE id = ?");
    $checkStmt->execute([$user_id]);
    
    if (!$checkStmt->fetch()) {
        ApiResponse::notFound("User not found");
    }
    
    // Build query
    $query = "SELECT * FROM notifications WHERE user_id = ?";
    $params = [$user_id];
    
    if ($is_read !== null && in_array($is_read, ['0', '1'])) {
        $query .= " AND is_read = ?";
        $params[] = (int)$is_read;
    }
    
    $query .= " ORDER BY created_at DESC LIMIT " . $limit . " OFFSET " . $offset;
    
    $stmt = $conn->prepare($query);
    $stmt->execute($params);
    $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $countQuery = "SELECT COUNT(*) as total FROM notifications WHERE user_id = ?";
    $countParams = [$user_id];
    
    if ($is_read !== null && in_array($is_read, ['0', '1'])) {
        $countQuery .= " AND is_read = ?";
        $countParams[] = (int)$is_read;
    }
    
    $countStmt = $conn->prepare($countQuery);
    $countStmt->execute($countParams);
    $count = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Type cast
    foreach ($notifications as &$notif) {
        $notif['id'] = (int)$notif['id'];
        $notif['user_id'] = (int)$notif['user_id'];
        $notif['related_id'] = $notif['related_id'] ? (int)$notif['related_id'] : null;
        $notif['is_read'] = (int)$notif['is_read'];
    }
    
    ApiResponse::success([
        'notifications' => $notifications,
        'total' => (int)$count,
        'limit' => $limit,
        'offset' => $offset,
        'has_more' => ($offset + $limit) < $count
    ], "Notifications retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve notifications");
} catch (Exception $e) {
    error_log("Error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
