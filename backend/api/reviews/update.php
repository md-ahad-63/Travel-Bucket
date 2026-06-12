<?php
/**
 * PUT /api/reviews/update.php
 * Update an existing review
 * 
 * Required JSON Body:
 *   - id: Review ID
 *   - user_id: User ID (for verification)
 * 
 * Optional JSON Fields:
 *   - rating, title, review_text, visited_date
 * 
 * Response: Updated review object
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
    
    // Allowed fields
    $allowed_fields = ['rating', 'review_text', 'visited_date'];
    
    $updates = [];
    $values = [];
    
    foreach ($allowed_fields as $field) {
        if (isset($data[$field]) && $data[$field] !== null) {
            if ($field === 'rating') {
                $rating = (int)$data[$field];
                if ($rating < 1 || $rating > 5) {
                    ApiResponse::badRequest("Rating must be between 1 and 5");
                }
                $values[] = $rating;
            } else {
                $values[] = $data[$field];
            }
            $updates[] = "$field = ?";
        }
    }
    
    if (empty($updates)) {
        ApiResponse::badRequest("No valid fields to update");
    }
    
    $updates[] = "updated_at = NOW()";
    $values[] = $id;
    $values[] = $user_id;
    
    $updateQuery = "UPDATE reviews_ratings SET " . implode(", ", $updates) . " WHERE id = ? AND user_id = ?";
    
    $stmt = $conn->prepare($updateQuery);
    
    if ($stmt->execute($values)) {
        // Update destination average rating if rating was changed
        $ratingStmt = $conn->prepare("
            UPDATE destinations 
            SET rating = (SELECT AVG(rating) FROM reviews_ratings WHERE destination_id = ?)
            WHERE id = ?
        ");
        $ratingStmt->execute([$destination_id, $destination_id]);
        
        // Fetch and return updated review
        $fetchStmt = $conn->prepare("SELECT * FROM reviews_ratings WHERE id = ?");
        $fetchStmt->execute([$id]);
        $updated = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        $updated['id'] = (int)$updated['id'];
        $updated['user_id'] = (int)$updated['user_id'];
        $updated['destination_id'] = (int)$updated['destination_id'];
        $updated['rating'] = (int)$updated['rating'];
        
        ApiResponse::success($updated, "Review updated successfully");
    } else {
        ApiResponse::serverError("Failed to update review");
    }
    
} catch (PDOException $e) {
    error_log("Database error in update.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in update.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
