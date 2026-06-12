<?php
/**
 * PUT /api/notifications/mark_read.php
 * Mark notification(s) as read
 * 
 * Required JSON Body:
 *   - user_id: User ID
 *   - notification_id (optional): Single notification ID to mark as read
 *   - mark_all (optional): If true, mark all as read for this user
 * 
 * Response: Success message
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!isset($data['user_id'])) {
        ApiResponse::badRequest("Missing required field: user_id");
    }
    
    $user_id = (int)$data['user_id'];
    $notification_id = isset($data['notification_id']) ? (int)$data['notification_id'] : null;
    $mark_all = $data['mark_all'] ?? false;
    
    // Verify user exists
    $checkStmt = $conn->prepare("SELECT id FROM users WHERE id = ?");
    $checkStmt->execute([$user_id]);
    
    if (!$checkStmt->fetch()) {
        ApiResponse::notFound("User not found");
    }
    
    if ($mark_all) {
        // Mark all notifications as read for user
        $stmt = $conn->prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?");
        $stmt->execute([$user_id]);
        $affected = $stmt->rowCount();
        
        ApiResponse::success(['marked_count' => $affected], "All notifications marked as read");
    } else if ($notification_id) {
        // Mark single notification as read
        $verifyStmt = $conn->prepare("SELECT id FROM notifications WHERE id = ? AND user_id = ?");
        $verifyStmt->execute([$notification_id, $user_id]);
        
        if (!$verifyStmt->fetch()) {
            ApiResponse::notFound("Notification not found");
        }
        
        $stmt = $conn->prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?");
        
        if ($stmt->execute([$notification_id, $user_id])) {
            ApiResponse::success(['notification_id' => $notification_id], "Notification marked as read");
        } else {
            ApiResponse::serverError("Failed to update notification");
        }
    } else {
        ApiResponse::badRequest("Please provide either notification_id or set mark_all to true");
    }
    
} catch (PDOException $e) {
    error_log("Database error in mark_read.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in mark_read.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
