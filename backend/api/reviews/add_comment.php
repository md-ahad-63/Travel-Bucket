<?php
/**
 * POST /api/reviews/add_comment.php
 * Add a comment to a review
 * 
 * Required JSON Body:
 *   - review_id: Review ID
 *   - user_id: User ID
 *   - comment_text: Comment content
 */

require_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!isset($data['review_id']) || !isset($data['user_id']) || !isset($data['comment_text'])) {
        ApiResponse::badRequest("Missing required fields: review_id, user_id, comment_text");
    }
    
    $review_id = (int)$data['review_id'];
    $user_id = (int)$data['user_id'];
    $comment_text = trim($data['comment_text']);
    
    if (empty($comment_text)) {
        ApiResponse::badRequest("Comment text cannot be empty");
    }
    
    $stmt = $conn->prepare("INSERT INTO review_comments (review_id, user_id, comment_text) VALUES (?, ?, ?)");
    
    if ($stmt->execute([$review_id, $user_id, $comment_text])) {
        $comment_id = $conn->lastInsertId();
        
        // Fetch new comment with user details
        $fetchStmt = $conn->prepare("
            SELECT rc.*, u.name as user_name, u.profile_pic as user_avatar 
            FROM review_comments rc 
            JOIN users u ON rc.user_id = u.id 
            WHERE rc.id = ?
        ");
        $fetchStmt->execute([$comment_id]);
        $comment = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        $comment['id'] = (int)$comment['id'];
        $comment['review_id'] = (int)$comment['review_id'];
        $comment['user_id'] = (int)$comment['user_id'];
        
        ApiResponse::success($comment, "Comment added successfully");
    } else {
        ApiResponse::serverError("Failed to add comment");
    }
    
} catch (PDOException $e) {
    error_log("Database error in add_comment.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    ApiResponse::serverError("An unexpected error occurred");
}
?>
