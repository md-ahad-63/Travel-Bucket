<?php
/**
 * PUT /api/users/update.php
 * Update user profile information
 * 
 * Required JSON Body:
 *   - user_id: User ID
 * 
 * Optional JSON Fields:
 *   - name, bio, location, preferred_travel_style, budget_range
 * 
 * Response: Updated user profile object
 */

include_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!isset($data['user_id'])) {
        ApiResponse::badRequest("Missing required field: user_id");
    }
    
    $user_id = (int)$data['user_id'];
    
    // Verify user exists
    $checkStmt = $conn->prepare("SELECT id FROM users WHERE id = ?");
    $checkStmt->execute([$user_id]);
    
    if (!$checkStmt->fetch()) {
        ApiResponse::notFound("User not found");
    }
    
    // Allowed fields to update
    $allowed_fields = ['name', 'bio', 'country', 'city', 'phone', 'profile_pic'];
    
    $updates = [];
    $values = [];
    
    foreach ($allowed_fields as $field) {
        if (isset($data[$field]) && $data[$field] !== null) {
            $updates[] = "$field = ?";
            $values[] = $data[$field];
        }
    }
    
    if (empty($updates)) {
        ApiResponse::badRequest("No valid fields to update");
    }
    
    // Add updated_at
    $updates[] = "updated_at = NOW()";
    $values[] = $user_id;
    
    $updateQuery = "UPDATE users SET " . implode(", ", $updates) . " WHERE id = ?";
    
    $stmt = $conn->prepare($updateQuery);
    
    if ($stmt->execute($values)) {
        // Fetch and return updated user
        $fetchStmt = $conn->prepare("
            SELECT 
                id, name, email, profile_pic, bio,
                country, city, phone,
                created_at, updated_at
            FROM users 
            WHERE id = ?
        ");
        $fetchStmt->execute([$user_id]);
        $updated = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        $updated['id'] = (int)$updated['id'];
        
        ApiResponse::success($updated, "User profile updated successfully");
    } else {
        ApiResponse::serverError("Failed to update user profile");
    }
    
} catch (PDOException $e) {
    error_log("Database error in update.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in update.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
