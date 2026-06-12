<?php
/**
 * PUT /api/shared-destinations/mark_viewed.php
 * Mark a shared destination as viewed
 * 
 * Required JSON Body:
 *   - share_id: Shared destination record ID
 * 
 * Response: Success message
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!isset($data['share_id'])) {
        ApiResponse::badRequest("Missing required field: share_id");
    }
    
    $share_id = (int)$data['share_id'];
    
    // Verify share exists
    $checkStmt = $conn->prepare("SELECT id FROM shared_destinations WHERE id = ?");
    $checkStmt->execute([$share_id]);
    
    if (!$checkStmt->fetch()) {
        ApiResponse::notFound("Shared destination not found");
    }
    
    // Update viewed_at timestamp
    $stmt = $conn->prepare("UPDATE shared_destinations SET viewed_at = NOW() WHERE id = ? AND viewed_at IS NULL");
    
    if ($stmt->execute([$share_id])) {
        ApiResponse::success(['share_id' => $share_id], "Marked as viewed");
    } else {
        ApiResponse::serverError("Failed to update view status");
    }
    
} catch (PDOException $e) {
    error_log("Database error in mark_viewed.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in mark_viewed.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
