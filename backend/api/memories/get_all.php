<?php
/**
 * GET /api/memories/get_all.php
 * Get all travel memories for a user
 * 
 * Required Parameters:
 *   - user_id (GET): User ID
 * 
 * Optional Parameters:
 *   - destination_id (GET): Filter by destination
 *   - limit (GET): Results per page (default: 50)
 *   - offset (GET): Pagination offset (default: 0)
 * 
 * Response: Array of memory objects
 */

require_once __DIR__ . '/../init.php';

try {
    $user_id = $_GET['user_id'] ?? null;
    
    if (!$user_id || !is_numeric($user_id)) {
        ApiResponse::badRequest("Missing or invalid user_id parameter");
    }
    
    $user_id = (int)$user_id;
    $destination_id = $_GET['destination_id'] ?? null;
    $limit = min((int)($_GET['limit'] ?? 50), 100);
    $offset = (int)($_GET['offset'] ?? 0);
    
    // Build query
    $query = "SELECT * FROM travel_memories WHERE user_id = ?";
    $params = [$user_id];
    
    if ($destination_id && is_numeric($destination_id)) {
        $query .= " AND destination_id = ?";
        $params[] = (int)$destination_id;
    }
    
    $query .= " ORDER BY created_at DESC LIMIT " . $limit . " OFFSET " . $offset;
    
    $stmt = $conn->prepare($query);
    $stmt->execute($params);
    $memories = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $countQuery = "SELECT COUNT(*) as total FROM travel_memories WHERE user_id = ?";
    $countParams = [$user_id];
    
    if ($destination_id && is_numeric($destination_id)) {
        $countQuery .= " AND destination_id = ?";
        $countParams[] = (int)$destination_id;
    }
    
    $countStmt = $conn->prepare($countQuery);
    $countStmt->execute($countParams);
    $count = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Type cast
    foreach ($memories as &$memory) {
        $memory['id'] = (int)$memory['id'];
        $memory['user_id'] = (int)$memory['user_id'];
        $memory['destination_id'] = (int)$memory['destination_id'];
    }
    
    $response_data = [
        'memories' => $memories,
        'total' => (int)$count,
        'limit' => $limit,
        'offset' => $offset,
        'has_more' => ($offset + $limit) < $count
    ];
    
    ApiResponse::success($response_data, "Travel memories retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve memories");
} catch (Exception $e) {
    error_log("Error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
