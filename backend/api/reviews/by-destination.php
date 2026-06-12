<?php
/**
 * GET /api/reviews/by-destination.php
 * Get all reviews for a destination
 * 
 * Required Parameters:
 *   - destination_id (GET): Destination ID
 * 
 * Optional Parameters:
 *   - sort (GET): Sort by (created_at, rating) - default: created_at
 *   - limit (GET): Results per page (default: 50)
 *   - offset (GET): Pagination offset (default: 0)
 * 
 * Response: Array of review objects
 */

require_once __DIR__ . '/../init.php';

try {
    $destination_id = $_GET['destination_id'] ?? null;
    
    if (!$destination_id || !is_numeric($destination_id)) {
        ApiResponse::badRequest("Missing or invalid destination_id parameter");
    }
    
    $destination_id = (int)$destination_id;
    $sort = $_GET['sort'] ?? 'created_at';
    $limit = min((int)($_GET['limit'] ?? 50), 100);
    $offset = (int)($_GET['offset'] ?? 0);
    
    // Validate sort
    $allowed_sorts = ['created_at', 'rating'];
    if (!in_array($sort, $allowed_sorts)) {
        $sort = 'created_at';
    }
    
    // Verify destination exists
    $destStmt = $conn->prepare("SELECT id FROM destinations WHERE id = ?");
    $destStmt->execute([$destination_id]);
    
    if (!$destStmt->fetch()) {
        ApiResponse::notFound("Destination not found");
    }
    
    // Fetch reviews
    $query = "
        SELECT 
            rr.id,
            rr.user_id,
            u.name as reviewer_name,
            u.profile_pic as reviewer_avatar,
            rr.destination_id,
            rr.rating,
            rr.review_text,
            rr.visit_date as visited_date,
            rr.helpful_count,
            rr.created_at
        FROM reviews_ratings rr
        JOIN users u ON rr.user_id = u.id
        WHERE rr.destination_id = ?
        ORDER BY rr." . $sort . " DESC
        LIMIT " . $limit . " OFFSET " . $offset . "
    ";
    
    $stmt = $conn->prepare($query);
    $stmt->execute([$destination_id]);
    $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $countStmt = $conn->prepare("SELECT COUNT(*) as total FROM reviews_ratings WHERE destination_id = ?");
    $countStmt->execute([$destination_id]);
    $count = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Type cast
    foreach ($reviews as &$review) {
        $review['id'] = (int)$review['id'];
        $review['user_id'] = (int)$review['user_id'];
        $review['destination_id'] = (int)$review['destination_id'];
        $review['rating'] = (int)$review['rating'];
        $review['helpful_count'] = (int)$review['helpful_count'];
    }
    
    $response_data = [
        'reviews' => $reviews,
        'total' => (int)$count,
        'limit' => $limit,
        'offset' => $offset,
        'has_more' => ($offset + $limit) < $count
    ];
    
    ApiResponse::success($response_data, "Reviews retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in by-destination.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve reviews");
} catch (Exception $e) {
    error_log("Error in by-destination.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
