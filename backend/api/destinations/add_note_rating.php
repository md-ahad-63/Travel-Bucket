<?php
/**
 * PUT /api/destinations/add_note_rating.php
 * Update notes and rating for a destination
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"));

    if (!$data || empty($data->id) || empty($data->user_id)) {
        ApiResponse::badRequest("Missing required fields: id, user_id");
    }

    $stmt = $conn->prepare("UPDATE destinations SET notes = ?, rating = ? WHERE id = ? AND user_id = ?");

    if ($stmt->execute([$data->notes ?? null, $data->rating ?? null, $data->id, $data->user_id])) {
        ApiResponse::success(null, "Note & rating saved!");
    } else {
        ApiResponse::serverError("Failed to save note and rating");
    }
} catch (Exception $e) {
    error_log("Error in add_note_rating.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
