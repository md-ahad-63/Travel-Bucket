<?php
/**
 * POST /api/reviews/create.php
 * Create a new review for a destination
 * 
 * Required JSON Body:
 *   - user_id: User ID
 *   - destination_id: Destination ID
 *   - rating: Rating (1-5)
 *   - review_text: Review content
 * 
 * Optional JSON Fields:
 *   - visited_date: Date visited (YYYY-MM-DD)
 * 
 * Response: Created review object
 */

require_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Validation
    $required = ['user_id', 'destination_id', 'rating', 'review_text'];
    foreach ($required as $field) {
        if (!isset($data[$field]) || empty($data[$field])) {
            ApiResponse::badRequest("Missing required field: $field");
        }
    }
    
    $user_id = (int)$data['user_id'];
    $destination_id = (int)$data['destination_id'];
    $rating = (int)$data['rating'];
    $review_text = $data['review_text'];
    $visited_date = $data['visited_date'] ?? date('Y-m-d');
    
    // Validate rating
    if ($rating < 1 || $rating > 5) {
        ApiResponse::badRequest("Rating must be between 1 and 5");
    }
    
    // Validate date if provided
    if ($visited_date && !strtotime($visited_date)) {
        ApiResponse::badRequest("Invalid date format. Use YYYY-MM-DD");
    }
    
    // Verify destination exists
    $destStmt = $conn->prepare("SELECT id FROM destinations WHERE id = ?");
    $destStmt->execute([$destination_id]);
    
    if (!$destStmt->fetch()) {
        ApiResponse::notFound("Destination not found");
    }
    
    // Check if user already reviewed this destination
    $existingStmt = $conn->prepare("
        SELECT id FROM reviews_ratings 
        WHERE user_id = ? AND destination_id = ?
    ");
    $existingStmt->execute([$user_id, $destination_id]);
    
    if ($existingStmt->fetch()) {
        ApiResponse::badRequest("You have already reviewed this destination. Please update your existing review.");
    }
    
    // Create review
    $stmt = $conn->prepare("
        INSERT INTO reviews_ratings (user_id, destination_id, rating, review_text, visit_date, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
    ");
    
    if ($stmt->execute([$user_id, $destination_id, $rating, $review_text, $visited_date])) {
        $review_id = $conn->lastInsertId();
        
        // Update destination average rating
        $ratingStmt = $conn->prepare("
            UPDATE destinations 
            SET rating = (SELECT AVG(rating) FROM reviews_ratings WHERE destination_id = ?)
            WHERE id = ?
        ");
        $ratingStmt->execute([$destination_id, $destination_id]);
        
        // Fetch and return created review
        $fetchStmt = $conn->prepare("
            SELECT * FROM reviews_ratings WHERE id = ?
        ");
        $fetchStmt->execute([$review_id]);
        $review = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        $review['id'] = (int)$review['id'];
        $review['user_id'] = (int)$review['user_id'];
        $review['destination_id'] = (int)$review['destination_id'];
        $review['rating'] = (int)$review['rating'];
        
        ApiResponse::created($review, "Review created successfully");
    } else {
        ApiResponse::serverError("Failed to create review");
    }
    
} catch (PDOException $e) {
    error_log("Database error in create.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in create.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
