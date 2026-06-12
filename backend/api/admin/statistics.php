<?php
/**
 * GET /api/admin/statistics.php
 * Get platform-wide statistics (Admin only)
 * 
 * Required Parameters:
 *   - admin_id (GET): Admin user ID
 * 
 * Response: Platform statistics object
 */

include_once __DIR__ . '/../init.php';

try {
    $admin_id = $_GET['admin_id'] ?? null;
    
    if (!$admin_id || !is_numeric($admin_id)) {
        ApiResponse::badRequest("Missing or invalid admin_id");
    }
    
    // Verify admin
    $stmt = $conn->prepare("SELECT role FROM users WHERE id = ?");
    $stmt->execute([(int)$admin_id]);
    $admin = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$admin || $admin['role'] !== 'admin') {
        ApiResponse::forbidden("Unauthorized");
    }
    
    $admin_id = (int)$admin_id;
    
    // Count total users
    $userStmt = $conn->query("SELECT COUNT(*) as total, SUM(CASE WHEN role='admin' THEN 1 ELSE 0 END) as admin_count FROM users");
    $userStats = $userStmt->fetch(PDO::FETCH_ASSOC);
    
    // Count destinations
    $destStmt = $conn->query("SELECT COUNT(*) as total, SUM(CASE WHEN status='visited' THEN 1 ELSE 0 END) as visited_count FROM destinations");
    $destStats = $destStmt->fetch(PDO::FETCH_ASSOC);
    
    // Count reviews
    $reviewStmt = $conn->query("SELECT COUNT(*) as total, AVG(rating) as avg_rating FROM reviews_ratings");
    $reviewStats = $reviewStmt->fetch(PDO::FETCH_ASSOC);
    
    // Count travel plans
    $planStmt = $conn->query("SELECT COUNT(*) as total, SUM(CASE WHEN status='completed' THEN 1 ELSE 0 END) as completed FROM travel_plans");
    $planStats = $planStmt->fetch(PDO::FETCH_ASSOC);
    
    // Count memories
    $memoryStmt = $conn->query("SELECT COUNT(*) as total FROM travel_memories");
    $memoryStats = $memoryStmt->fetch(PDO::FETCH_ASSOC);
    
    // Get unique countries
    $countryStmt = $conn->query("SELECT COUNT(DISTINCT country) as total FROM destinations");
    $countryStats = $countryStmt->fetch(PDO::FETCH_ASSOC);
    
    $stats = [
        'users' => [
            'total' => (int)($userStats['total'] ?? 0),
            'admins' => (int)($userStats['admin_count'] ?? 0),
            'regular_users' => (int)($userStats['total'] ?? 0) - (int)($userStats['admin_count'] ?? 0)
        ],
        'destinations' => [
            'total' => (int)($destStats['total'] ?? 0),
            'visited' => (int)($destStats['visited_count'] ?? 0)
        ],
        'reviews' => [
            'total' => (int)($reviewStats['total'] ?? 0),
            'average_rating' => $reviewStats['avg_rating'] ? (float)$reviewStats['avg_rating'] : 0
        ],
        'travel_plans' => [
            'total' => (int)($planStats['total'] ?? 0),
            'completed' => (int)($planStats['completed'] ?? 0)
        ],
        'memories' => [
            'total' => (int)($memoryStats['total'] ?? 0)
        ],
        'countries' => (int)($countryStats['total'] ?? 0)
    ];
    
    ApiResponse::success($stats, "Platform statistics retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in statistics.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve statistics");
} catch (Exception $e) {
    error_log("Error in statistics.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
