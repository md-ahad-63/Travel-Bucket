<?php
/**
 * GET /api/destinations/get.php
 * Fetch a single destination (aliased to get_one.php logic)
 */

include_once __DIR__ . '/../init.php';

try {
    $id      = $_GET['id'] ?? null;
    $user_id = $_GET['user_id'] ?? null;

    if (!$id || !$user_id) {
        ApiResponse::badRequest("Missing parameters: id, user_id");
    }

    $stmt = $conn->prepare("SELECT * FROM destinations WHERE id = ? AND user_id = ?");
    $stmt->execute([$id, $user_id]);
    $dest = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($dest) {
        // Type cast numeric fields for consistency
        $dest['id'] = (int)$dest['id'];
        $dest['user_id'] = (int)$dest['user_id'];
        $dest['budget'] = (float)$dest['budget'];
        $dest['rating'] = $dest['rating'] ? (float)$dest['rating'] : null;
        $dest['is_favorite'] = (int)$dest['is_favorite'];
        
        ApiResponse::success($dest);
    } else {
        ApiResponse::notFound("Destination not found");
    }
} catch (Exception $e) {
    error_log("Error in get.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
