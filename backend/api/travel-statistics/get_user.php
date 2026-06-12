<?php
/**
 * GET /api/travel-statistics/get_user.php
 * Get detailed travel statistics for a user
 * 
 * Required Parameters:
 *   - user_id (GET): User ID
 * 
 * Response: Travel statistics object
 */

include_once __DIR__ . '/../init.php';

try {
    $user_id = $_GET['user_id'] ?? null;
    
    if (!$user_id || !is_numeric($user_id)) {
        ApiResponse::badRequest("Missing or invalid user_id parameter");
    }
    
    $user_id = (int)$user_id;
    
    // Verify user exists
    $checkStmt = $conn->prepare("SELECT id FROM users WHERE id = ?");
    $checkStmt->execute([$user_id]);
    
    if (!$checkStmt->fetch()) {
        ApiResponse::notFound("User not found");
    }
    
    // Fetch travel statistics
    $stmt = $conn->prepare("SELECT * FROM travel_statistics WHERE user_id = ?");
    $stmt->execute([$user_id]);
    $stats = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$stats) {
        // Create default stats if not exists
        $insertStmt = $conn->prepare("INSERT INTO travel_statistics (user_id) VALUES (?)");
        $insertStmt->execute([$user_id]);
        
        $stmt = $conn->prepare("SELECT * FROM travel_statistics WHERE user_id = ?");
        $stmt->execute([$user_id]);
        $stats = $stmt->fetch(PDO::FETCH_ASSOC);
    }
    
    // Type cast
    $stats['id'] = (int)$stats['id'];
    $stats['user_id'] = (int)$stats['user_id'];
    $stats['countries_visited'] = (int)$stats['countries_visited'];
    $stats['cities_visited'] = (int)$stats['cities_visited'];
    $stats['destinations_planned'] = (int)$stats['destinations_planned'];
    $stats['total_trips'] = (int)$stats['total_trips'];
    $stats['total_budget_spent'] = (float)$stats['total_budget_spent'];
    $stats['avg_trip_duration'] = (int)$stats['avg_trip_duration'];
    $stats['longest_trip'] = (int)$stats['longest_trip'];
    
    ApiResponse::success($stats, "Travel statistics retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_user.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve travel statistics");
} catch (Exception $e) {
    error_log("Error in get_user.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
