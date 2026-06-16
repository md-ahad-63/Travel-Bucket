<?php
/**
 * POST /api/community/create.php
 * Create a community post
 * 
 * Required JSON Body:
 *   - user_id: User ID
 *   - content: Post content (text)
 * 
 * Optional:
 *   - image_url: Image URL (optional)
 * 
 * Response: Created post object
 */

require_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!isset($data['user_id']) || !isset($data['content'])) {
        ApiResponse::badRequest("Missing required fields: user_id, content");
    }
    
    $user_id = (int)$data['user_id'];
    $content = trim($data['content']);
    $image_url = $data['image_url'] ?? null;
    
    if (empty($content)) {
        ApiResponse::badRequest("Post content cannot be empty");
    }
    
    if (strlen($content) > 5000) {
        ApiResponse::badRequest("Post content is too long (max 5000 characters)");
    }
    
    // Verify user exists
    $userStmt = $conn->prepare("SELECT id FROM users WHERE id = ?");
    $userStmt->execute([$user_id]);
    if (!$userStmt->fetch()) {
        ApiResponse::notFound("User not found");
    }
    
    // Create post
    $stmt = $conn->prepare("
        INSERT INTO community_posts (user_id, content, image_url, likes_count, comments_count)
        VALUES (?, ?, ?, 0, 0)
    ");
    
    if ($stmt->execute([$user_id, $content, $image_url])) {
        $postId = $conn->lastInsertId();
        
        // Fetch and return the created post with user info
        $fetchStmt = $conn->prepare("
            SELECT 
                cp.id,
                cp.user_id,
                cp.content,
                cp.image_url,
                cp.likes_count,
                cp.comments_count,
                cp.created_at,
                cp.updated_at,
                u.name as user_name,
                u.avatar as user_avatar,
                u.email as user_email
            FROM community_posts cp
            JOIN users u ON cp.user_id = u.id
            WHERE cp.id = ?
        ");
        $fetchStmt->execute([$postId]);
        $post = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        $post['id'] = (int)$post['id'];
        $post['user_id'] = (int)$post['user_id'];
        $post['likes_count'] = (int)$post['likes_count'];
        $post['comments_count'] = (int)$post['comments_count'];
        
        ApiResponse::success($post, "Post created successfully", 201);
    } else {
        ApiResponse::serverError("Failed to create post");
    }
    
} catch (PDOException $e) {
    error_log("Database error in create.php: " . $e->getMessage());
    error_log("SQL Error Code: " . $e->getCode());
    ApiResponse::serverError("Database error: " . $e->getMessage(), 500, [
        "error_code" => $e->getCode()
    ]);
} catch (Exception $e) {
    error_log("Error in create.php: " . $e->getMessage());
    ApiResponse::serverError("Server error: " . $e->getMessage());
}
?>
