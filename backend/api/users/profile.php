<?php
/**
 * GET /api/users/profile.php
 * Get user profile information
 * 
 * Required Parameters:
 *   - user_id (GET): User ID
 * 
 * Response: User profile object with all details
 */

include_once __DIR__ . '/../init.php';

try {
    $user_id = $_GET['user_id'] ?? null;
    
    if (!$user_id || !is_numeric($user_id)) {
        ApiResponse::badRequest("Missing or invalid user_id parameter");
    }
    
    $user_id = (int)$user_id;
    
    // Fetch user profile
    $stmt = $conn->prepare("
        SELECT 
            id, 
            name, 
            email, 
            profile_pic, 
            bio,
            country,
            city,
            phone,
            role,
            status,
            created_at,
            updated_at
        FROM users 
        WHERE id = ?
    ");
    
    $stmt->execute([$user_id]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        ApiResponse::notFound("User not found");
    }
    
    // Type cast numeric fields
    $user['id'] = (int)$user['id'];
    
    // Get user statistics
    $statsStmt = $conn->prepare("
        SELECT 
            COUNT(*) as total_destinations,
            SUM(CASE WHEN is_favorite = 1 THEN 1 ELSE 0 END) as favorite_count,
            SUM(CASE WHEN status = 'visited' THEN 1 ELSE 0 END) as visited_count,
            SUM(CASE WHEN status = 'visiting' THEN 1 ELSE 0 END) as visiting_count,
            SUM(CASE WHEN status = 'planning' THEN 1 ELSE 0 END) as planning_count,
            COALESCE(AVG(rating), 0) as average_rating
        FROM destinations 
        WHERE user_id = ?
    ");
    
    $statsStmt->execute([$user_id]);
    $stats = $statsStmt->fetch(PDO::FETCH_ASSOC);
    
    // Type cast stats
    $stats['total_destinations'] = (int)($stats['total_destinations'] ?? 0);
    $stats['favorite_count'] = (int)($stats['favorite_count'] ?? 0);
    $stats['visited_count'] = (int)($stats['visited_count'] ?? 0);
    $stats['visiting_count'] = (int)($stats['visiting_count'] ?? 0);
    $stats['planning_count'] = (int)($stats['planning_count'] ?? 0);
    $stats['average_rating'] = (float)($stats['average_rating'] ?? 0);
    
    $user['stats'] = $stats;
    
    ApiResponse::success($user, "User profile retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in profile.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve user profile");
} catch (Exception $e) {
    error_log("Error in profile.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
