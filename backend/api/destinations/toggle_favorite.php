<?php
/**
 * POST /api/destinations/toggle_favorite.php
 * Toggle favorite status of a destination
 */

include_once __DIR__ . '/../init.php';

try {
    $input = file_get_contents("php://input");
    $data = json_decode($input);
    
    if (!$data || empty($data->id) || empty($data->user_id) || !isset($data->is_favorite)) {
        ApiResponse::badRequest("Missing required fields: id, user_id, is_favorite");
    }

    $stmt = $conn->prepare("UPDATE destinations SET is_favorite = ? WHERE id = ? AND user_id = ?");

    if ($stmt->execute([(int)$data->is_favorite, (int)$data->id, (int)$data->user_id])) {
        ApiResponse::success(null, "Favorite updated");
    } else {
        ApiResponse::serverError("Failed to update favorite");
    }
} catch (Exception $e) {
    error_log("Error in toggle_favorite.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
