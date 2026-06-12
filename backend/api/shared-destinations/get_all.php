<?php
/**
 * GET /api/shared-destinations/get_all.php
 * Get all destinations shared by a user
 * 
 * Required Parameters:
 *   - user_id (GET): User ID (owner of shared destinations)
 * 
 * Optional Parameters:
 *   - limit (GET): Number of results (default: 50, max: 100)
 *   - offset (GET): Offset for pagination (default: 0)
 * 
 * Response: Array of shared destination objects
 */

include_once __DIR__ . '/../init.php';

try {
    $user_id = $_GET['user_id'] ?? null;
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
    
    // Fetch shared destinations with destination and recipient info
    $query = "
        SELECT 
            sd.id,
            sd.destination_id,
            sd.shared_by,
            sd.shared_with_email,
            sd.shared_at,
            sd.viewed_at,
            d.city,
            d.country,
            d.image_url,
            d.status,
            d.rating,
            u.name as shared_with_name
        FROM shared_destinations sd
        JOIN destinations d ON sd.destination_id = d.id
        LEFT JOIN users u ON u.email = sd.shared_with_email
        WHERE sd.shared_by = ?
        ORDER BY sd.shared_at DESC
        LIMIT " . $limit . " OFFSET " . $offset . "
    ";
    
    $stmt = $conn->prepare($query);
    $stmt->execute([$user_id]);
    $shares = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $countStmt = $conn->prepare("SELECT COUNT(*) as total FROM shared_destinations WHERE shared_by = ?");
    $countStmt->execute([$user_id]);
    $count = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Type cast
    foreach ($shares as &$share) {
        $share['id'] = (int)$share['id'];
        $share['destination_id'] = (int)$share['destination_id'];
        $share['shared_by'] = (int)$share['shared_by'];
        $share['rating'] = $share['rating'] ? (float)$share['rating'] : null;
    }
    
    ApiResponse::success([
        'shares' => $shares,
        'total' => (int)$count,
        'limit' => $limit,
        'offset' => $offset,
        'has_more' => ($offset + $limit) < $count
    ], "Shared destinations retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve shared destinations");
} catch (Exception $e) {
    error_log("Error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
