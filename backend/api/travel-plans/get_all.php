<?php
/**
 * GET /api/travel-plans/get_all.php
 * Get all travel plans for a user
 * 
 * Required Parameters:
 *   - user_id (GET): User ID
 * 
 * Optional Parameters:
 *   - status (GET): Filter by status (planning, ongoing, completed)
 *   - sort (GET): Sort by (created_at, start_date, budget)
 *   - limit (GET): Results per page (default: 50)
 *   - offset (GET): Pagination offset (default: 0)
 * 
 * Response: Array of travel plan objects
 */

require_once __DIR__ . '/../init.php';

try {
    $user_id = $_GET['user_id'] ?? null;
    
    if (!$user_id || !is_numeric($user_id)) {
        ApiResponse::badRequest("Missing or invalid user_id parameter");
    }
    
    $user_id = (int)$user_id;
    $status = $_GET['status'] ?? null;
    $sort = $_GET['sort'] ?? 'start_date';
    $limit = min((int)($_GET['limit'] ?? 50), 100);
    $offset = (int)($_GET['offset'] ?? 0);
    
    // Validate sort parameter
    $allowed_sorts = ['created_at', 'start_date', 'budget'];
    if (!in_array($sort, $allowed_sorts)) {
        $sort = 'start_date';
    }
    
    // Build query
    $query = "SELECT * FROM travel_plans WHERE user_id = ?";
    $params = [$user_id];
    
    // Add status filter
    if ($status && in_array($status, ['planning', 'ongoing', 'completed'])) {
        $query .= " AND status = ?";
        $params[] = $status;
    }
    
    // Add sorting and pagination
    $query .= " ORDER BY " . $sort . " DESC LIMIT " . $limit . " OFFSET " . $offset;
    
    $stmt = $conn->prepare($query);
    $stmt->execute($params);
    $plans = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $countQuery = "SELECT COUNT(*) as total FROM travel_plans WHERE user_id = ?";
    $countParams = [$user_id];
    
    if ($status && in_array($status, ['planning', 'ongoing', 'completed'])) {
        $countQuery .= " AND status = ?";
        $countParams[] = $status;
    }
    
    $countStmt = $conn->prepare($countQuery);
    $countStmt->execute($countParams);
    $count = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Type cast numeric fields
    foreach ($plans as &$plan) {
        $plan['id'] = (int)$plan['id'];
        $plan['user_id'] = (int)$plan['user_id'];
        $plan['budget'] = (float)$plan['budget'];
        $plan['destinations_count'] = (int)$plan['destinations_count'];
        $plan['is_public'] = (int)$plan['is_public'];
    }
    
    $response_data = [
        'plans' => $plans,
        'total' => (int)$count,
        'limit' => $limit,
        'offset' => $offset,
        'has_more' => ($offset + $limit) < $count
    ];
    
    ApiResponse::success($response_data, "Travel plans retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve travel plans");
} catch (Exception $e) {
    error_log("Error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
