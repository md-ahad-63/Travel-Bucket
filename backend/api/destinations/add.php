<?php
/**
 * POST /api/destinations/add.php
 * Add a new destination
 */

include_once __DIR__ . '/../init.php';

try {
    $input = file_get_contents("php://input");
    $data = json_decode($input);

    if (!$data || empty($data->user_id) || empty($data->city) || empty($data->country)) {
        ApiResponse::badRequest("Missing required fields: user_id, city, country");
    }

    $stmt = $conn->prepare("
        INSERT INTO destinations (user_id, city, country, latitude, longitude, budget, travel_type, priority, season, image_url, status, notes, rating, budget_type, visit_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");

    $execute_result = $stmt->execute([
        (int)$data->user_id,
        $data->city,
        $data->country,
        isset($data->latitude) ? (float)$data->latitude : null,
        isset($data->longitude) ? (float)$data->longitude : null,
        isset($data->budget) ? (string)$data->budget : null,
        $data->travel_type ?? null,
        $data->priority ?? null,
        $data->season ?? null,
        $data->image_url ?? null,
        $data->status ?? 'planned',
        $data->notes ?? null,
        $data->rating ?? null,
        $data->budget_type ?? null,
        $data->visit_date ?? null,
    ]);

    if ($execute_result) {
        $lastId = $conn->lastInsertId();
        // Fetch the complete destination object to return to frontend
        $fetchStmt = $conn->prepare("SELECT * FROM destinations WHERE id = ?");
        $fetchStmt->execute([$lastId]);
        $destination = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        if ($destination) {
            // Format response
            $destination['id'] = (int)$destination['id'];
            $destination['user_id'] = (int)$destination['user_id'];
            $destination['budget'] = (float)($destination['budget'] ?? 0);
            $destination['is_favorite'] = (int)($destination['is_favorite'] ?? 0);
            ApiResponse::created($destination, "Destination added successfully!");
        } else {
            ApiResponse::created(["id" => $lastId], "Destination added!");
        }
    } else {
        $errors = $stmt->errorInfo();
        error_log("DB Error in add.php: " . json_encode($errors));
        ApiResponse::serverError("Failed to add destination");
    }
} catch (Exception $e) {
    error_log("Exception in add.php: " . $e->getMessage());
    ApiResponse::serverError("Server error: " . $e->getMessage());
}
?>
