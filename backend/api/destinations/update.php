<?php
/**
 * PUT /api/destinations/update.php
 * Update an existing destination
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);

    if (!isset($data['id']) || !isset($data['user_id'])) {
        ApiResponse::badRequest("Missing required fields: id, user_id");
    }

    $id = (int)$data['id'];
    $user_id = (int)$data['user_id'];

    $checkStmt = $conn->prepare("SELECT * FROM destinations WHERE id = ? AND user_id = ?");       
    $checkStmt->execute([$id, $user_id]);
    $destination = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if (!$destination) {
        ApiResponse::notFound("Destination not found or you don't have permission");
    }

    $allowed_fields = [
        'city', 'country', 'latitude', 'longitude', 'budget', 
        'travel_type', 'season', 'priority', 'status', 
        'image_url', 'notes', 'rating', 'visit_date', 'budget_type'
    ];

    $updates = [];
    $values = [];

    foreach ($allowed_fields as $field) {
        if (isset($data[$field]) && $data[$field] !== null) {
            $updates[] = "$field = ?";
            if (in_array($field, ['latitude', 'longitude', 'budget', 'rating'])) {
                $values[] = (float)$data[$field];
            } else {
                $values[] = $data[$field];
            }
        }
    }

    if (empty($updates)) {
        ApiResponse::badRequest("No valid fields to update");
    }

    $updates[] = "updated_at = NOW()";
    $values[] = $id;
    $values[] = $user_id;

    $updateQuery = "UPDATE destinations SET " . implode(", ", $updates) . " WHERE id = ? AND user_id = ?";

    $stmt = $conn->prepare($updateQuery);

    if ($stmt->execute($values)) {
        $fetchStmt = $conn->prepare("SELECT * FROM destinations WHERE id = ? AND user_id = ?");   
        $fetchStmt->execute([$id, $user_id]);
        $updated = $fetchStmt->fetch(PDO::FETCH_ASSOC);

        $updated['id'] = (int)$updated['id'];
        $updated['user_id'] = (int)$updated['user_id'];
        $updated['latitude'] = $updated['latitude'] ? (float)$updated['latitude'] : null;
        $updated['longitude'] = $updated['longitude'] ? (float)$updated['longitude'] : null;
        $updated['budget'] = (float)$updated['budget'];
        $updated['rating'] = $updated['rating'] ? (float)$updated['rating'] : null;
        $updated['is_favorite'] = (int)$updated['is_favorite'];

        ApiResponse::success($updated, "Destination updated successfully");
    } else {
        ApiResponse::serverError("Failed to update destination");
    }

} catch (PDOException $e) {
    error_log("Database error in update.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in update.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
