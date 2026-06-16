<?php
/**
 * GET /api/community/get_comments.php?post_id=X
 * Get all comments for a community post
 * 
 * Query Parameters:
 *   - post_id: Post ID (required)
 *   - limit: Number of comments (default: 20)
 *   - offset: Offset (default: 0)
 * 
 * Response: Array of comments with user info
 */

require_once __DIR__ . '/../init.php';

try {
    if (!isset($_GET['post_id'])) {
        ApiResponse::badRequest("Missing required parameter: post_id");
    }
    
    $post_id = (int)$_GET['post_id'];
    $limit = min((int)($_GET['limit'] ?? 20), 100);
    $offset = (int)($_GET['offset'] ?? 0);
    
    // Verify post exists
    $postStmt = $conn->prepare("SELECT id FROM community_posts WHERE id = ?");
    $postStmt->execute([$post_id]);
    if (!$postStmt->fetch()) {
        ApiResponse::notFound("Post not found");
    }
    
    // Fetch comments
    $stmt = $conn->prepare("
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
        WHERE cpc.post_id = ?
        ORDER BY cpc.created_at ASC
        LIMIT " . intval($limit) . " OFFSET " . intval($offset) . "
    ");
    
    $stmt->execute([$post_id]);
    $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Cast integers
    foreach ($comments as &$comment) {
        $comment['id'] = (int)$comment['id'];
        $comment['post_id'] = (int)$comment['post_id'];
        $comment['user_id'] = (int)$comment['user_id'];
    }
    
    ApiResponse::success([
        "comments" => $comments,
        "count" => count($comments)
    ], "Comments retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_comments.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in get_comments.php: " . $e->getMessage());
    ApiResponse::serverError("Server error");
}
?>
