<?php
/**
 * GET /api/activity-logs/get_all.php
 * Get activity logs for a user
 * 
 * Required Parameters:
 *   - user_id (GET): User ID
 * 
 * Optional Parameters:
 *   - action (GET): Filter by action type
 *   - limit (GET): Number of results (default: 50, max: 100)
 *   - offset (GET): Offset for pagination (default: 0)
 * 
 * Response: Array of activity log objects
 */

include_once __DIR__ . '/../init.php';

try {
    $user_id = $_GET['user_id'] ?? null;
    $action = $_GET['action'] ?? null;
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
    $query = "SELECT * FROM activity_logs WHERE user_id = ?";
    $params = [$user_id];
    
    if ($action) {
        $query .= " AND action = ?";
        $params[] = $action;
    }
    
    $query .= " ORDER BY created_at DESC LIMIT " . $limit . " OFFSET " . $offset;
    
    $stmt = $conn->prepare($query);
    $stmt->execute($params);
    $logs = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $countQuery = "SELECT COUNT(*) as total FROM activity_logs WHERE user_id = ?";
    $countParams = [$user_id];
    
    if ($action) {
        $countQuery .= " AND action = ?";
        $countParams[] = $action;
    }
    
    $countStmt = $conn->prepare($countQuery);
    $countStmt->execute($countParams);
    $count = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Type cast
    foreach ($logs as &$log) {
        $log['id'] = (int)$log['id'];
        $log['user_id'] = (int)$log['user_id'];
        $log['entity_id'] = $log['entity_id'] ? (int)$log['entity_id'] : null;
    }
    
    ApiResponse::success([
        'logs' => $logs,
        'total' => (int)$count,
        'limit' => $limit,
        'offset' => $offset,
        'has_more' => ($offset + $limit) < $count
    ], "Activity logs retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve activity logs");
} catch (Exception $e) {
    error_log("Error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
