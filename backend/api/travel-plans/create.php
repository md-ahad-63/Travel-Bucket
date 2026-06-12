<?php
/**
 * POST /api/travel-plans/create.php
 * Create a new travel plan
 * 
 * Required JSON Body:
 *   - user_id: User ID
 *   - name: Travel plan name
 *   - description: Plan description
 *   - start_date: Start date (YYYY-MM-DD)
 *   - end_date: End date (YYYY-MM-DD)
 * 
 * Optional JSON Fields:
 *   - budget: Total budget
 *   - status: planning, ongoing, completed (default: planning)
 * 
 * Response: Created travel plan object with ID
 */

require_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Validation
    $required = ['user_id', 'name', 'description', 'start_date', 'end_date'];
    foreach ($required as $field) {
        if (!isset($data[$field]) || empty($data[$field])) {
            ApiResponse::badRequest("Missing required field: $field");
        }
    }
    
    $user_id = (int)$data['user_id'];
    $name = $data['name'];
    $description = $data['description'];
    $start_date = $data['start_date'];
    $end_date = $data['end_date'];
    $budget = isset($data['budget']) ? (float)$data['budget'] : 0;
    $status = $data['status'] ?? 'planning';
    
    // Validate dates
    if (!strtotime($start_date) || !strtotime($end_date)) {
        ApiResponse::badRequest("Invalid date format. Use YYYY-MM-DD");
    }
    
    // Validate date order
    if (strtotime($start_date) > strtotime($end_date)) {
        ApiResponse::badRequest("Start date must be before end date");
    }
    
    // Validate status
    if (!in_array($status, ['planning', 'ongoing', 'completed'])) {
        ApiResponse::badRequest("Invalid status. Must be: planning, ongoing, or completed");
    }
    
    // Insert travel plan
    $stmt = $conn->prepare("
        INSERT INTO travel_plans (user_id, name, description, start_date, end_date, budget, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
    ");
    
    if ($stmt->execute([$user_id, $name, $description, $start_date, $end_date, $budget, $status])) {
        $plan_id = $conn->lastInsertId();
        
        // Fetch and return created plan
        $fetchStmt = $conn->prepare("
            SELECT * FROM travel_plans 
            WHERE id = ? AND user_id = ?
        ");
        $fetchStmt->execute([$plan_id, $user_id]);
        $plan = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$plan) {
            ApiResponse::serverError("Failed to retrieve created plan");
            return;
        }
        
        // Type cast
        $plan['id'] = (int)$plan['id'];
        $plan['user_id'] = (int)$plan['user_id'];
        $plan['budget'] = (float)$plan['budget'];
        $plan['destinations_count'] = (int)$plan['destinations_count'];
        $plan['is_public'] = (int)$plan['is_public'];
        
        ApiResponse::created($plan, "Travel plan created successfully");
    } else {
        ApiResponse::serverError("Failed to create travel plan");
    }
    
} catch (PDOException $e) {
    error_log("Database error in create.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in create.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
