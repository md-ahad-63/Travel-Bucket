<?php
/**
 * PUT /api/travel-plans/update.php
 * Update a travel plan
 * 
 * Required JSON Body:
 *   - id: Travel plan ID
 *   - user_id: User ID
 * 
 * Optional JSON Fields:
 *   - title, description, start_date, end_date, budget, status
 * 
 * Response: Updated travel plan object
 */

require_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!isset($data['id']) || !isset($data['user_id'])) {
        ApiResponse::badRequest("Missing required fields: id, user_id");
    }
    
    $id = (int)$data['id'];
    $user_id = (int)$data['user_id'];
    
    // Verify plan exists and belongs to user
    $checkStmt = $conn->prepare("SELECT id FROM travel_plans WHERE id = ? AND user_id = ?");
    $checkStmt->execute([$id, $user_id]);
    
    if (!$checkStmt->fetch()) {
        ApiResponse::notFound("Travel plan not found");
    }
    
    // Allowed fields
    $allowed_fields = ['name', 'description', 'start_date', 'end_date', 'budget', 'status'];
    
    $updates = [];
    $values = [];
    
    foreach ($allowed_fields as $field) {
        if (isset($data[$field]) && $data[$field] !== null) {
            $updates[] = "$field = ?";
            
            if ($field === 'budget') {
                $values[] = (float)$data[$field];
            } else {
                $values[] = $data[$field];
            }
        }
    }
    
    if (empty($updates)) {
        ApiResponse::badRequest("No valid fields to update");
    }
    
    // Validate dates if provided
    if (isset($data['start_date']) && isset($data['end_date'])) {
        if (strtotime($data['start_date']) > strtotime($data['end_date'])) {
            ApiResponse::badRequest("Start date must be before end date");
        }
    }
    
    // Validate status if provided
    if (isset($data['status']) && !in_array($data['status'], ['planning', 'ongoing', 'completed'])) {
        ApiResponse::badRequest("Invalid status");
    }
    
    $updates[] = "updated_at = NOW()";
    $values[] = $id;
    $values[] = $user_id;
    
    $updateQuery = "UPDATE travel_plans SET " . implode(", ", $updates) . " WHERE id = ? AND user_id = ?";
    
    $stmt = $conn->prepare($updateQuery);
    
    if ($stmt->execute($values)) {
        // Fetch and return updated plan
        $fetchStmt = $conn->prepare("SELECT * FROM travel_plans WHERE id = ? AND user_id = ?");
        $fetchStmt->execute([$id, $user_id]);
        $updated = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        $updated['id'] = (int)$updated['id'];
        $updated['user_id'] = (int)$updated['user_id'];
        $updated['budget'] = (float)$updated['budget'];
        $updated['destinations_count'] = (int)$updated['destinations_count'];
        $updated['is_public'] = (int)$updated['is_public'];
        
        ApiResponse::success($updated, "Travel plan updated successfully");
    } else {
        ApiResponse::serverError("Failed to update travel plan");
    }
    
} catch (PDOException $e) {
    error_log("Database error in update.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in update.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
