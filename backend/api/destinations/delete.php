<?php
/**
 * DELETE /api/destinations/delete.php
 * Delete a destination
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Validation
    if (!isset($data['id']) || !isset($data['user_id'])) {
        ApiResponse::badRequest("Missing required fields: id, user_id");
    }
    
    $id = (int)$data['id'];
    $user_id = (int)$data['user_id'];
    
    // Verify destination exists and belongs to user
    $checkStmt = $conn->prepare("SELECT id FROM destinations WHERE id = ? AND user_id = ?");
    $checkStmt->execute([$id, $user_id]);
    
    if (!$checkStmt->fetch()) {
        ApiResponse::notFound("Destination not found or you don't have permission to delete it");
    }
    
    // Delete the destination
    $stmt = $conn->prepare("DELETE FROM destinations WHERE id = ? AND user_id = ?");
    
    if ($stmt->execute([$id, $user_id])) {
        ApiResponse::success(
            ['id' => $id],
            "Destination deleted successfully"
        );
    } else {
        ApiResponse::serverError("Failed to delete destination");
    }
    
} catch (PDOException $e) {
    error_log("Database error in delete.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in delete.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
