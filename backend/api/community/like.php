<?php
/**
 * POST /api/community/like.php
 * Like a community post
 * 
 * Required JSON Body:
 *   - post_id: Post ID
 *   - user_id: User ID
 * 
 * Response: Success message with updated likes count
 */

require_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!isset($data['post_id']) || !isset($data['user_id'])) {
        ApiResponse::badRequest("Missing required fields: post_id, user_id");
    }
    
    $post_id = (int)$data['post_id'];
    $user_id = (int)$data['user_id'];
    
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
    
    // Check if already liked
    $checkStmt = $conn->prepare("SELECT id FROM community_post_likes WHERE post_id = ? AND user_id = ?");
    $checkStmt->execute([$post_id, $user_id]);
    
    if ($checkStmt->fetch()) {
        ApiResponse::badRequest("You have already liked this post");
    }
    
    // Add like
    $stmt = $conn->prepare("
        INSERT INTO community_post_likes (post_id, user_id)
        VALUES (?, ?)
    ");
    
    if ($stmt->execute([$post_id, $user_id])) {
        // Update likes count
        $updateStmt = $conn->prepare("
            UPDATE community_posts 
            SET likes_count = likes_count + 1 
            WHERE id = ?
        ");
        $updateStmt->execute([$post_id]);
        
        // Get updated post
        $fetchStmt = $conn->prepare("SELECT likes_count FROM community_posts WHERE id = ?");
        $fetchStmt->execute([$post_id]);
        $post = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        ApiResponse::success([
            "likes_count" => (int)$post['likes_count']
        ], "Post liked successfully");
    } else {
        ApiResponse::serverError("Failed to like post");
    }
    
} catch (PDOException $e) {
    error_log("Database error in like.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in like.php: " . $e->getMessage());
    ApiResponse::serverError("Server error");
}
?>
