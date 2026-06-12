<?php
/**
 * DELETE /api/travel-plans/delete.php
 * Delete a travel plan and all its associated data
 * 
 * Required JSON Body:
 *   - id: Travel plan ID
 *   - user_id: User ID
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
    
    // Verify plan exists and belongs to user
    $checkStmt = $conn->prepare("SELECT id FROM travel_plans WHERE id = ? AND user_id = ?");
    $checkStmt->execute([$id, $user_id]);
    
    if (!$checkStmt->fetch()) {
        ApiResponse::notFound("Travel plan not found");
    }
    
    // Delete travel plan destinations first (foreign key constraint)
    $delDestStmt = $conn->prepare("DELETE FROM travel_plan_destinations WHERE plan_id = ?");
    $delDestStmt->execute([$id]);
    
    // Delete travel plan
    $delStmt = $conn->prepare("DELETE FROM travel_plans WHERE id = ? AND user_id = ?");
    
    if ($delStmt->execute([$id, $user_id])) {
        ApiResponse::success(
            ['id' => $id],
            "Travel plan deleted successfully"
        );
    } else {
        ApiResponse::serverError("Failed to delete travel plan");
    }
    
} catch (PDOException $e) {
    error_log("Database error in delete.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in delete.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
