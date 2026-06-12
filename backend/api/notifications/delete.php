<?php
/**
 * DELETE /api/notifications/delete.php
 * Delete a notification
 * 
 * Required JSON Body:
 *   - user_id: User ID
 *   - notification_id: Notification ID to delete
 * 
 * Response: Success message
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!isset($data['user_id']) || !isset($data['notification_id'])) {
        ApiResponse::badRequest("Missing required fields: user_id, notification_id");
    }
    
    $user_id = (int)$data['user_id'];
    $notification_id = (int)$data['notification_id'];
    
    // Verify notification exists and belongs to user
    $checkStmt = $conn->prepare("SELECT id FROM notifications WHERE id = ? AND user_id = ?");
    $checkStmt->execute([$notification_id, $user_id]);
    
    if (!$checkStmt->fetch()) {
        ApiResponse::notFound("Notification not found");
    }
    
    // Delete notification
    $delStmt = $conn->prepare("DELETE FROM notifications WHERE id = ? AND user_id = ?");
    
    if ($delStmt->execute([$notification_id, $user_id])) {
        ApiResponse::success(
            ['notification_id' => $notification_id],
            "Notification deleted successfully"
        );
    } else {
        ApiResponse::serverError("Failed to delete notification");
    }
    
} catch (PDOException $e) {
    error_log("Database error in delete.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in delete.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
