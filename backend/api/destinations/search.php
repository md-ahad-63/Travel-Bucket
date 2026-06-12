<?php
/**
 * GET /api/destinations/search.php
 * Search destinations by city, country, or notes
 */

include_once __DIR__ . '/../init.php';

try {
    $user_id = $_GET['user_id'] ?? null;
    $query = $_GET['q'] ?? null;
    $limit = min((int)($_GET['limit'] ?? 50), 100);
    $offset = (int)($_GET['offset'] ?? 0);
    
    // Validation
    if (!$user_id) {
        ApiResponse::badRequest("Missing required parameter: user_id");
    }
    
    if (!$query) {
        ApiResponse::badRequest("Missing required parameter: q (search query)");
    }
    
    $user_id = (int)$user_id;
    $search = "%" . $query . "%";
    
    // Search in city, country, and notes
    $sql = "
        SELECT * FROM destinations 
        WHERE user_id = ? 
        AND (
            city LIKE ? 
            OR country LIKE ? 
            OR notes LIKE ?
        )
        ORDER BY CASE 
            WHEN city LIKE ? THEN 1
            WHEN country LIKE ? THEN 2
            ELSE 3
        END, created_at DESC
        LIMIT ? OFFSET ?
    ";
    
    $stmt = $conn->prepare($sql);
    $stmt->execute([
        $user_id,
        $search,
        $search,
        $search,
        $search,  // For CASE ordering
        $search,  // For CASE ordering
        $limit,
        $offset
    ]);
    
    $destinations = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $countSql = "
        SELECT COUNT(*) as total FROM destinations 
        WHERE user_id = ? 
        AND (
            city LIKE ? 
            OR country LIKE ? 
            OR notes LIKE ?
        )
    ";
    
    $countStmt = $conn->prepare($countSql);
    $countStmt->execute([
        $user_id,
        $search,
        $search,
        $search
    ]);
    
    $count = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Type cast numeric fields
    foreach ($destinations as &$dest) {
        $dest['id'] = (int)$dest['id'];
        $dest['user_id'] = (int)$dest['user_id'];
        $dest['budget'] = (float)$dest['budget'];
        $dest['rating'] = $dest['rating'] ? (float)$dest['rating'] : null;
        $dest['is_favorite'] = (int)$dest['is_favorite'];
    }
    
    $response_data = [
        'destinations' => $destinations,
        'query' => $query,
        'total' => (int)$count,
        'limit' => $limit,
        'offset' => $offset,
        'has_more' => ($offset + $limit) < $count
    ];
    
    ApiResponse::success($response_data, "Search completed successfully");
    
} catch (PDOException $e) {
    error_log("Database error in search.php: " . $e->getMessage());
    ApiResponse::serverError("Search failed");
} catch (Exception $e) {
    error_log("Error in search.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
