<?php 
/**
 * PUT /api/destinations/update_status.php
 * Update the status of a destination (e.g., planned, visiting, visited)
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"));

    if (!$data || empty($data->id) || empty($data->user_id) || empty($data->status)) {
        ApiResponse::badRequest("Missing required fields: id, user_id, status");
    }

    $stmt = $conn->prepare("UPDATE destinations SET status = ? WHERE id = ? AND user_id = ?");

    if ($stmt->execute([$data->status, $data->id, $data->user_id])) {
        ApiResponse::success(null, "Status updated");
    } else {
        ApiResponse::serverError("Update failed");
    }
} catch (Exception $e) {
    error_log("Error in update_status.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
