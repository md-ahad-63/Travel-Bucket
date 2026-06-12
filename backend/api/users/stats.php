<?php
/**
 * GET /api/users/stats.php
 * Get user travel statistics
 * 
 * Required Parameters:
 *   - user_id (GET): User ID
 * 
 * Response: User travel statistics object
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
    
    // Initialize default stats
    $dest_stats = [
        'total_destinations' => 0,
        'favorite_count' => 0,
        'visited_count' => 0,
        'visiting_count' => 0,
        'planning_count' => 0,
        'average_rating' => 0,
        'total_budget_planned' => 0,
        'countries_visited' => 0
    ];
    
    $plans_stats = [
        'total_plans' => 0,
        'active_plans' => 0,
        'completed_plans' => 0,
        'destinations_in_plans' => 0
    ];
    
    $reviews_stats = [
        'total_reviews' => 0,
        'average_review_rating' => 0
    ];
    
    $memories_stats = [
        'total_memories' => 0
    ];
    
    // Get destination statistics (if table exists)
    try {
        $destStmt = $conn->prepare("
            SELECT 
                COUNT(*) as total_destinations,
                SUM(CASE WHEN is_favorite = 1 THEN 1 ELSE 0 END) as favorite_count,
                SUM(CASE WHEN status IN ('visited', 'completed') THEN 1 ELSE 0 END) as visited_count,
                SUM(CASE WHEN status IN ('planned') THEN 1 ELSE 0 END) as planning_count,
                COALESCE(AVG(rating), 0) as average_rating,
                COALESCE(SUM(CAST(budget AS DECIMAL(10,2))), 0) as total_budget_planned,
                COUNT(DISTINCT country) as countries_visited
            FROM destinations 
            WHERE user_id = ?
        ");
        
        if ($destStmt->execute([$user_id])) {
            $dest_stats = $destStmt->fetch(PDO::FETCH_ASSOC) ?: $dest_stats;
        }
    } catch (Exception $e) {
        error_log("Warning: Could not fetch destination stats: " . $e->getMessage());
    }
    
    // Get travel plan statistics (if table exists)
    try {
        $plansStmt = $conn->prepare("
            SELECT 
                COUNT(*) as total_plans,
                SUM(CASE WHEN status IN ('planning', 'ongoing') THEN 1 ELSE 0 END) as active_plans,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_plans,
                COUNT(DISTINCT destination_id) as destinations_in_plans
            FROM travel_plans 
            WHERE user_id = ?
        ");
        
        if ($plansStmt->execute([$user_id])) {
            $plans_stats = $plansStmt->fetch(PDO::FETCH_ASSOC) ?: $plans_stats;
        }
    } catch (Exception $e) {
        error_log("Warning: Could not fetch travel plan stats: " . $e->getMessage());
    }
    
    // Get review statistics (if table exists)
    try {
        $reviewsStmt = $conn->prepare("
            SELECT 
                COUNT(*) as total_reviews,
                COALESCE(AVG(rating), 0) as average_review_rating
            FROM reviews_ratings 
            WHERE user_id = ?
        ");
        
        if ($reviewsStmt->execute([$user_id])) {
            $reviews_stats = $reviewsStmt->fetch(PDO::FETCH_ASSOC) ?: $reviews_stats;
        }
    } catch (Exception $e) {
        error_log("Warning: Could not fetch review stats: " . $e->getMessage());
    }
    
    // Get travel memories count (if table exists)
    try {
        $memoriesStmt = $conn->prepare("
            SELECT COUNT(*) as total_memories
            FROM travel_memories 
            WHERE user_id = ?
        ");
        
        if ($memoriesStmt->execute([$user_id])) {
            $memories_stats = $memoriesStmt->fetch(PDO::FETCH_ASSOC) ?: $memories_stats;
        }
    } catch (Exception $e) {
        error_log("Warning: Could not fetch memory stats: " . $e->getMessage());
    }
    
    // Compile statistics
    $stats = [
        'destinations' => [
            'total' => (int)($dest_stats['total_destinations'] ?? 0),
            'favorites' => (int)($dest_stats['favorite_count'] ?? 0),
            'visited' => (int)($dest_stats['visited_count'] ?? 0),
            'planning' => (int)($dest_stats['planning_count'] ?? 0),
            'average_rating' => (float)($dest_stats['average_rating'] ?? 0),
            'total_budget_planned' => (float)($dest_stats['total_budget_planned'] ?? 0),
            'countries_visited' => (int)($dest_stats['countries_visited'] ?? 0)
        ],
        'travel_plans' => [
            'total' => (int)($plans_stats['total_plans'] ?? 0),
            'active' => (int)($plans_stats['active_plans'] ?? 0),
            'completed' => (int)($plans_stats['completed_plans'] ?? 0),
            'destinations_in_plans' => (int)($plans_stats['destinations_in_plans'] ?? 0)
        ],
        'reviews' => [
            'total' => (int)($reviews_stats['total_reviews'] ?? 0),
            'average_rating' => (float)($reviews_stats['average_review_rating'] ?? 0)
        ],
        'memories' => [
            'total' => (int)($memories_stats['total_memories'] ?? 0)
        ]
    ];
    
    ApiResponse::success($stats, "User statistics retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in stats.php: " . $e->getMessage());
    ApiResponse::serverError("Database error fetching statistics", substr($e->getMessage(), 0, 100));
} catch (Exception $e) {
    error_log("Error in stats.php: " . $e->getMessage());
    ApiResponse::serverError("Error retrieving statistics", substr($e->getMessage(), 0, 100));
}
?>
