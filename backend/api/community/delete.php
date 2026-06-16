<?php
/**
 * DELETE /api/community/delete.php
 * Delete a community post (only by post owner)
 * 
 * Required JSON Body:
 *   - id: Post ID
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
    
    // Verify post belongs to user
    $checkStmt = $conn->prepare("SELECT id FROM community_posts WHERE id = ? AND user_id = ?");
    $checkStmt->execute([$id, $user_id]);
    
    if (!$checkStmt->fetch()) {
        ApiResponse::forbidden("You can only delete your own posts");
    }
    
    // Delete post (comments and likes will be deleted via CASCADE)
    $stmt = $conn->prepare("DELETE FROM community_posts WHERE id = ? AND user_id = ?");
    
    if ($stmt->execute([$id, $user_id])) {
        ApiResponse::success(null, "Post deleted successfully");
    } else {
        ApiResponse::serverError("Failed to delete post");
    }
    
} catch (PDOException $e) {
    error_log("Database error in delete.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in delete.php: " . $e->getMessage());
    ApiResponse::serverError("Server error");
}
?>
