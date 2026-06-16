<?php
/**
 * POST /api/community/add_comment.php
 * Add a comment to a community post
 * 
 * Required JSON Body:
 *   - post_id: Post ID
 *   - user_id: User ID
 *   - comment_text: Comment text
 * 
 * Response: Created comment with user info
 */

require_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!isset($data['post_id']) || !isset($data['user_id']) || !isset($data['comment_text'])) {
        ApiResponse::badRequest("Missing required fields: post_id, user_id, comment_text");
    }
    
    $post_id = (int)$data['post_id'];
    $user_id = (int)$data['user_id'];
    $comment_text = trim($data['comment_text']);
    
    if (empty($comment_text)) {
        ApiResponse::badRequest("Comment cannot be empty");
    }
    
    if (strlen($comment_text) > 1000) {
        ApiResponse::badRequest("Comment is too long (max 1000 characters)");
    }
    
    // Verify post exists
    $postStmt = $conn->prepare("SELECT id FROM community_posts WHERE id = ?");
    $postStmt->execute([$post_id]);
    if (!$postStmt->fetch()) {
        ApiResponse::notFound("Post not found");
    }
    
    // Verify user exists
    $userStmt = $conn->prepare("SELECT id FROM users WHERE id = ?");
    $userStmt->execute([$user_id]);
    if (!$userStmt->fetch()) {
        ApiResponse::notFound("User not found");
    }
    
    // Create comment
    $stmt = $conn->prepare("
        INSERT INTO community_post_comments (post_id, user_id, comment_text)
        VALUES (?, ?, ?)
    ");
    
    if ($stmt->execute([$post_id, $user_id, $comment_text])) {
        $commentId = $conn->lastInsertId();
        
        // Update comments count
        $updateStmt = $conn->prepare("
            UPDATE community_posts 
            SET comments_count = comments_count + 1 
            WHERE id = ?
        ");
        $updateStmt->execute([$post_id]);
        
        // Fetch and return the comment with user info
        $fetchStmt = $conn->prepare("
            SELECT 
                cpc.id,
                cpc.post_id,
                cpc.user_id,
                cpc.comment_text,
                cpc.created_at,
                u.name as user_name,
                u.avatar as user_avatar
            FROM community_post_comments cpc
            JOIN users u ON cpc.user_id = u.id
            WHERE cpc.id = ?
        ");
        $fetchStmt->execute([$commentId]);
        $comment = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        $comment['id'] = (int)$comment['id'];
        $comment['post_id'] = (int)$comment['post_id'];
        $comment['user_id'] = (int)$comment['user_id'];
        
        ApiResponse::success($comment, "Comment added successfully", 201);
    } else {
        ApiResponse::serverError("Failed to add comment");
    }
    
} catch (PDOException $e) {
    error_log("Database error in add_comment.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in add_comment.php: " . $e->getMessage());
    ApiResponse::serverError("Server error");
}
?>
