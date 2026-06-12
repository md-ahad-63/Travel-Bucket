<?php
/**
 * POST /api/travel-plans/add-destination.php
 * Add a destination to a travel plan
 * 
 * Required JSON Body:
 *   - travel_plan_id: Travel plan ID
 *   - destination_id: Destination ID
 *   - user_id: User ID
 * 
 * Optional JSON Fields:
 *   - order: Order in the plan (default: last)
 * 
 * Response: Added destination object
 */

require_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Validation
    $required = ['travel_plan_id', 'destination_id', 'user_id'];
    foreach ($required as $field) {
        if (!isset($data[$field])) {
            ApiResponse::badRequest("Missing required field: $field");
        }
    }
    
    $travel_plan_id = (int)$data['travel_plan_id'];
    $destination_id = (int)$data['destination_id'];
    $user_id = (int)$data['user_id'];
    
    // Verify travel plan belongs to user
    $planStmt = $conn->prepare("SELECT id FROM travel_plans WHERE id = ? AND user_id = ?");
    $planStmt->execute([$travel_plan_id, $user_id]);
    
    if (!$planStmt->fetch()) {
        ApiResponse::notFound("Travel plan not found");
    }
    
    // Verify destination belongs to user
    $destStmt = $conn->prepare("SELECT id FROM destinations WHERE id = ? AND user_id = ?");
    $destStmt->execute([$destination_id, $user_id]);
    
    if (!$destStmt->fetch()) {
        ApiResponse::notFound("Destination not found");
    }
    
    // Check if destination already in plan
    $checkStmt = $conn->prepare("
        SELECT id FROM travel_plan_destinations 
        WHERE plan_id = ? AND destination_id = ?
    ");
    $checkStmt->execute([$travel_plan_id, $destination_id]);
    
    if ($checkStmt->fetch()) {
        ApiResponse::badRequest("This destination is already in the travel plan");
    }
    
    // Get next order number
    $orderStmt = $conn->prepare("
        SELECT COALESCE(MAX(visit_order), 0) + 1 as next_order
        FROM travel_plan_destinations
        WHERE plan_id = ?
    ");
    $orderStmt->execute([$travel_plan_id]);
    $order = $orderStmt->fetch(PDO::FETCH_ASSOC)['next_order'];
    
    if (isset($data['order']) && is_numeric($data['order'])) {
        $order = (int)$data['order'];
    }
    
    // Add destination to plan
    $addStmt = $conn->prepare("
        INSERT INTO travel_plan_destinations (plan_id, destination_id, visit_order, created_at)
        VALUES (?, ?, ?, NOW())
    ");
    
    if ($addStmt->execute([$travel_plan_id, $destination_id, $order])) {
        // Fetch and return destination
        $fetchStmt = $conn->prepare("
            SELECT * FROM destinations WHERE id = ? AND user_id = ?
        ");
        $fetchStmt->execute([$destination_id, $user_id]);
        $destination = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        $destination['id'] = (int)$destination['id'];
        $destination['user_id'] = (int)$destination['user_id'];
        $destination['budget'] = (float)$destination['budget'];
        $destination['is_favorite'] = (int)$destination['is_favorite'];
        $destination['rating'] = $destination['rating'] ? (int)$destination['rating'] : null;
        $destination['latitude'] = $destination['latitude'] ? (float)$destination['latitude'] : null;
        $destination['longitude'] = $destination['longitude'] ? (float)$destination['longitude'] : null;
        
        ApiResponse::success(
            array_merge($destination, ['order' => $order]),
            "Destination added to travel plan successfully"
        );
    } else {
        ApiResponse::serverError("Failed to add destination to travel plan");
    }
    
} catch (PDOException $e) {
    error_log("Database error in add-destination.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in add-destination.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
