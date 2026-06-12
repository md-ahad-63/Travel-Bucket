<?php
/**
 * GET /api/reviews/get_comments.php
 * Get all comments for a specific review
 * 
 * Required Parameters:
 *   - review_id (GET): Review ID
 */

require_once __DIR__ . '/../init.php';

try {
    $review_id = $_GET['review_id'] ?? null;
    
    if (!$review_id || !is_numeric($review_id)) {
        ApiResponse::badRequest("Missing or invalid review_id parameter");
    }
    
    $review_id = (int)$review_id;
    
    $stmt = $conn->prepare("
        SELECT rc.*, u.name as user_name, u.profile_pic as user_avatar 
        FROM review_comments rc 
        JOIN users u ON rc.user_id = u.id 
        WHERE rc.review_id = ?
        ORDER BY rc.created_at ASC
    ");
    $stmt->execute([$review_id]);
    $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($comments as &$comment) {
        $comment['id'] = (int)$comment['id'];
        $comment['review_id'] = (int)$comment['review_id'];
        $comment['user_id'] = (int)$comment['user_id'];
    }
    
    ApiResponse::success($comments, "Comments retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_comments.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    ApiResponse::serverError("An unexpected error occurred");
}
?>
