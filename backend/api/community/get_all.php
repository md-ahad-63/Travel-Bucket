<?php
/**
 * GET /api/community/get_all.php
 * Get all community posts (paginated)
 * 
 * Query Parameters:
 *   - limit: Number of posts per page (default: 20, max: 100)
 *   - offset: Number of posts to skip (default: 0)
 *   - user_id: (Optional) Filter by specific user
 * 
 * Response: Array of posts with user info
 */

require_once __DIR__ . '/../init.php';

try {
    $limit = min((int)($_GET['limit'] ?? 20), 100);
    $offset = (int)($_GET['offset'] ?? 0);
    $user_id = isset($_GET['user_id']) ? (int)$_GET['user_id'] : null;
    
    $query = "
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
    ";
    
    $params = [];
    
    if ($user_id) {
        $query .= " WHERE cp.user_id = ?";
        $params[] = $user_id;
    }
    
    // LIMIT and OFFSET must be in the query, not bound parameters
    $query .= " ORDER BY cp.created_at DESC LIMIT " . intval($limit) . " OFFSET " . intval($offset);
    
    $stmt = $conn->prepare($query);
    $stmt->execute($params);
    $posts = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Cast integers
    foreach ($posts as &$post) {
        $post['id'] = (int)$post['id'];
        $post['user_id'] = (int)$post['user_id'];
        $post['likes_count'] = (int)$post['likes_count'];
        $post['comments_count'] = (int)$post['comments_count'];
    }
    
    ApiResponse::success([
        "posts" => $posts,
        "limit" => $limit,
        "offset" => $offset,
        "count" => count($posts)
    ], "Posts retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_all.php: " . $e->getMessage());
    error_log("SQL Error Code: " . $e->getCode());
    error_log("Trace: " . $e->getTraceAsString());
    ApiResponse::serverError("Database error: " . $e->getMessage(), 500, [
        "error_code" => $e->getCode(),
        "message" => "Failed to retrieve posts from database"
    ]);
} catch (Exception $e) {
    error_log("Error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("Server error: " . $e->getMessage());
}
?>
