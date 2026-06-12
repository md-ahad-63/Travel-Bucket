<?php
/**
 * DELETE /api/memories/delete.php
 * Delete a travel memory
 * 
 * Required JSON Body:
 *   - id: Memory ID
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
    
    // Verify memory belongs to user
    $checkStmt = $conn->prepare("SELECT id FROM travel_memories WHERE id = ? AND user_id = ?");
    $checkStmt->execute([$id, $user_id]);
    
    if (!$checkStmt->fetch()) {
        ApiResponse::notFound("Memory not found or you don't have permission");
    }
    
    // Delete memory
    $delStmt = $conn->prepare("DELETE FROM travel_memories WHERE id = ? AND user_id = ?");
    
    if ($delStmt->execute([$id, $user_id])) {
        ApiResponse::success(
            ['id' => $id],
            "Travel memory deleted successfully"
        );
    } else {
        ApiResponse::serverError("Failed to delete travel memory");
    }
    
} catch (PDOException $e) {
    error_log("Database error in delete.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in delete.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
