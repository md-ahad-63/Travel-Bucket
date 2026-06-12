<?php
/**
 * POST /api/reviews/add_note_rating.php
 * Add helpful count / note rating to a review
 * 
 * Required JSON Body:
 *   - review_id: Review ID
 *   - helpful: Boolean - whether found helpful (true/false)
 * 
 * Response: Updated review object
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!isset($data['review_id']) || !isset($data['helpful'])) {
        ApiResponse::badRequest("Missing required fields: review_id, helpful");
    }
    
    $review_id = (int)$data['review_id'];
    $helpful = (bool)$data['helpful'];
    
    // Verify review exists
    $checkStmt = $conn->prepare("SELECT id, helpful_count FROM reviews_ratings WHERE id = ?");
    $checkStmt->execute([$review_id]);
    $review = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$review) {
        ApiResponse::notFound("Review not found");
    }
    
    // Update helpful count
    $change = $helpful ? 1 : -1;
    $newCount = max(0, (int)$review['helpful_count'] + $change);
    
    $stmt = $conn->prepare("UPDATE reviews_ratings SET helpful_count = ? WHERE id = ?");
    
    if ($stmt->execute([$newCount, $review_id])) {
        // Fetch and return updated review
        $fetchStmt = $conn->prepare("SELECT * FROM reviews_ratings WHERE id = ?");
        $fetchStmt->execute([$review_id]);
        $updatedReview = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        $updatedReview['id'] = (int)$updatedReview['id'];
        $updatedReview['destination_id'] = (int)$updatedReview['destination_id'];
        $updatedReview['user_id'] = (int)$updatedReview['user_id'];
        $updatedReview['rating'] = (int)$updatedReview['rating'];
        $updatedReview['helpful_count'] = (int)$updatedReview['helpful_count'];
        $updatedReview['is_verified_traveler'] = (int)$updatedReview['is_verified_traveler'];
        
        ApiResponse::success($updatedReview, "Review rating updated successfully");
    } else {
        ApiResponse::serverError("Failed to update review");
    }
    
} catch (PDOException $e) {
    error_log("Database error in add_note_rating.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in add_note_rating.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
