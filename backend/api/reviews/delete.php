<?php
/**
 * DELETE /api/reviews/delete.php
 * Delete a review
 * 
 * Required JSON Body:
 *   - id: Review ID
 *   - user_id: User ID (for verification)
 * 
 * Response: Success message
 */

require_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!isset($data['id']) || !isset($data['user_id'])) {
        ApiResponse::badRequest("Missing required fields: id, user_id");
    }
    
    $id = (int)$data['id'];
    $user_id = (int)$data['user_id'];
    
    // Verify review belongs to user
    $checkStmt = $conn->prepare("SELECT destination_id FROM reviews_ratings WHERE id = ? AND user_id = ?");
    $checkStmt->execute([$id, $user_id]);
    $review = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$review) {
        ApiResponse::notFound("Review not found or you don't have permission");
    }
    
    $destination_id = $review['destination_id'];
    
    // Delete review
    $delStmt = $conn->prepare("DELETE FROM reviews_ratings WHERE id = ? AND user_id = ?");
    
    if ($delStmt->execute([$id, $user_id])) {
        // Update destination average rating
        $ratingStmt = $conn->prepare("
            UPDATE destinations 
            SET rating = (SELECT COALESCE(AVG(rating), 0) FROM reviews_ratings WHERE destination_id = ?)
            WHERE id = ?
        ");
        $ratingStmt->execute([$destination_id, $destination_id]);
        
        ApiResponse::success(
            ['id' => $id],
            "Review deleted successfully"
        );
    } else {
        ApiResponse::serverError("Failed to delete review");
    }
    
} catch (PDOException $e) {
    error_log("Database error in delete.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in delete.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
