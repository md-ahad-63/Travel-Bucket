<?php
/**
 * GET /api/reviews/get_all.php
 * Get all reviews from all users for the community feed
 * 
 * Optional Parameters:
 *   - limit (GET): Results per page (default: 20)
 *   - offset (GET): Pagination offset (default: 0)
 * 
 * Response: Array of review objects with reviewer and destination details
 */

require_once __DIR__ . '/../init.php';

try {
    $limit = min((int)($_GET['limit'] ?? 20), 100);
    $offset = (int)($_GET['offset'] ?? 0);
    
    // Fetch reviews with user and destination details and comment count
    $query = "
        SELECT 
            rr.id,
            rr.user_id,
            u.name as reviewer_name,
            u.profile_pic as reviewer_avatar,
            rr.destination_id,
            d.city as destination_city,
            d.country as destination_country,
            rr.rating,
            rr.review_text,
            rr.visit_date,
            rr.helpful_count,
            rr.created_at,
            (SELECT COUNT(*) FROM review_comments WHERE review_id = rr.id) as comment_count
        FROM reviews_ratings rr
        JOIN users u ON rr.user_id = u.id
        JOIN destinations d ON rr.destination_id = d.id
        ORDER BY rr.created_at DESC
        LIMIT " . $limit . " OFFSET " . $offset . "
    ";
    
    $stmt = $conn->prepare($query);
    $stmt->execute();
    $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count for pagination
    $countStmt = $conn->query("SELECT COUNT(*) as total FROM reviews_ratings");
    $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Type cast
    foreach ($reviews as &$review) {
        $review['id'] = (int)$review['id'];
        $review['user_id'] = (int)$review['user_id'];
        $review['destination_id'] = (int)$review['destination_id'];
        $review['rating'] = (int)$review['rating'];
        $review['helpful_count'] = (int)$review['helpful_count'];
        $review['comment_count'] = (int)$review['comment_count'];
    }
    
    ApiResponse::success([
        'reviews' => $reviews,
        'total' => (int)$total,
        'has_more' => ($offset + $limit) < $total
    ], "Community feed retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in reviews/get_all.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve community feed");
} catch (Exception $e) {
    error_log("Error in reviews/get_all.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
