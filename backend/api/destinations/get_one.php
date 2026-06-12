<?php
/**
 * GET /api/destinations/get_one.php
 * Fetch a single destination by ID
 */

include_once __DIR__ . '/../init.php';

try {
    $id = $_GET['id'] ?? null;
    $user_id = $_GET['user_id'] ?? null;
    
    // Validation
    if (!$id || !$user_id) {
        ApiResponse::badRequest("Missing required parameters: id, user_id");
    }
    
    if (!is_numeric($id) || !is_numeric($user_id)) {
        ApiResponse::badRequest("Invalid parameter format");
    }
    
    $id = (int)$id;
    $user_id = (int)$user_id;
    
    // Fetch destination
    $stmt = $conn->prepare("
        SELECT * FROM destinations 
        WHERE id = ? AND user_id = ?
    ");
    $stmt->execute([$id, $user_id]);
    $destination = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$destination) {
        ApiResponse::notFound("Destination not found");
    }
    
    // Type cast numeric fields
    $destination['id'] = (int)$destination['id'];
    $destination['user_id'] = (int)$destination['user_id'];
    $destination['budget'] = (float)$destination['budget'];
    $destination['rating'] = $destination['rating'] ? (float)$destination['rating'] : null;
    $destination['is_favorite'] = (int)$destination['is_favorite'];
    
    ApiResponse::success($destination, "Destination retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_one.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve destination");
} catch (Exception $e) {
    error_log("Error in get_one.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
