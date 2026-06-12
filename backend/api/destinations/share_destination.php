<?php 
/**
 * POST /api/destinations/share_destination.php
 * Share a destination with another user via email
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"));

    if (!$data || empty($data->destination_id) || empty($data->shared_by) || empty($data->shared_with_email)) {
        ApiResponse::badRequest("Missing required fields: destination_id, shared_by, shared_with_email");
    }

    // Check if destination exists and belongs to the sharer
    $check = $conn->prepare("SELECT id FROM destinations WHERE id = ? AND user_id = ?");
    $check->execute([$data->destination_id, $data->shared_by]);

    if ($check->rowCount() === 0) {
        ApiResponse::notFound("Destination not found or you don't have permission to share it");
    }

    // Check if already shared
    $dup = $conn->prepare("SELECT id FROM shared_destinations WHERE destination_id = ? AND shared_with_email = ?");
    $dup->execute([$data->destination_id, $data->shared_with_email]);

    if ($dup->rowCount() > 0) {
        ApiResponse::badRequest("Already shared with this person");
    }

    $stmt = $conn->prepare("INSERT INTO shared_destinations (destination_id, shared_by, shared_with_email) VALUES (?, ?, ?)");

    if ($stmt->execute([$data->destination_id, $data->shared_by, $data->shared_with_email])) {
        ApiResponse::success(null, "Shared successfully!");
    } else {
        ApiResponse::serverError("Share failed");
    }
} catch (Exception $e) {
    error_log("Error in share_destination.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
