<?php
/**
 * GET /api/travel-plans/get_one.php
 * Get a single travel plan with its destinations
 * 
 * Required Parameters:
 *   - id (GET): Travel plan ID
 *   - user_id (GET): User ID
 * 
 * Response: Travel plan object with destinations array
 */

require_once __DIR__ . '/../init.php';

try {
    $id = $_GET['id'] ?? null;
    $user_id = $_GET['user_id'] ?? null;
    
    if (!$id || !$user_id || !is_numeric($id) || !is_numeric($user_id)) {
        ApiResponse::badRequest("Missing or invalid parameters: id, user_id");
    }
    
    $id = (int)$id;
    $user_id = (int)$user_id;
    
    // Fetch travel plan
    $stmt = $conn->prepare("SELECT * FROM travel_plans WHERE id = ? AND user_id = ?");
    $stmt->execute([$id, $user_id]);
    $plan = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$plan) {
        ApiResponse::notFound("Travel plan not found");
    }
    
    // Fetch destinations in this plan
    $destStmt = $conn->prepare("
        SELECT d.* FROM destinations d
        JOIN travel_plan_destinations tpd ON d.id = tpd.destination_id
        WHERE tpd.plan_id = ? AND d.user_id = ?
        ORDER BY tpd.visit_order ASC
    ");
    $destStmt->execute([$id, $user_id]);
    $destinations = $destStmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Type cast
    $plan['id'] = (int)$plan['id'];
    $plan['user_id'] = (int)$plan['user_id'];
    $plan['budget'] = (float)$plan['budget'];
    $plan['destinations_count'] = (int)$plan['destinations_count'];
    $plan['is_public'] = (int)$plan['is_public'];
    
    foreach ($destinations as &$dest) {
        $dest['id'] = (int)$dest['id'];
        $dest['user_id'] = (int)$dest['user_id'];
        $dest['budget'] = (float)$dest['budget'];
        $dest['is_favorite'] = (int)$dest['is_favorite'];
        $dest['rating'] = $dest['rating'] ? (int)$dest['rating'] : null;
        $dest['latitude'] = $dest['latitude'] ? (float)$dest['latitude'] : null;
        $dest['longitude'] = $dest['longitude'] ? (float)$dest['longitude'] : null;
    }
    
    $plan['destinations'] = $destinations;
    
    ApiResponse::success($plan, "Travel plan retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_one.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve travel plan");
} catch (Exception $e) {
    error_log("Error in get_one.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
