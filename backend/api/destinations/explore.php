<?php
/**
 * GET /api/destinations/explore.php
 * Get all destinations that have reviews
 */

require_once __DIR__ . '/../init.php';

try {
    $limit = min((int)($_GET['limit'] ?? 20), 100);
    $offset = (int)($_GET['offset'] ?? 0);
    $sort = $_GET['sort'] ?? 'rating';
    
    // Simple query without complex GROUP BY
    $query = "
        SELECT DISTINCT
            d.id,
            d.city,
            d.country,
            d.latitude,
            d.longitude,
            d.image_url,
            d.notes,
            d.rating,
            d.budget,
            d.budget_type,
            d.season,
            d.travel_type,
            d.status,
            d.created_at,
            u.id as user_id,
            u.name as user_name,
            u.profile_pic as user_avatar
        FROM destinations d
        JOIN users u ON d.user_id = u.id
        INNER JOIN reviews_ratings rr ON d.id = rr.destination_id
    ";
    
    // Add sorting
    if ($sort === 'rating') {
        $query .= " ORDER BY d.rating DESC, d.created_at DESC";
    } elseif ($sort === 'created_at') {
        $query .= " ORDER BY d.created_at DESC";
    } else {
        $query .= " ORDER BY d.rating DESC";
    }
    
    $query .= " LIMIT " . intval($limit) . " OFFSET " . intval($offset);
    
    $stmt = $conn->prepare($query);
    $stmt->execute();
    $destinations = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get review count for each destination
    foreach ($destinations as &$dest) {
        $reviewStmt = $conn->prepare("
            SELECT COUNT(*) as count FROM reviews_ratings WHERE destination_id = ?
        ");
        $reviewStmt->execute([$dest['id']]);
        $reviewData = $reviewStmt->fetch(PDO::FETCH_ASSOC);
        $dest['reviews_count'] = (int)($reviewData['count'] ?? 0);
        $dest['avg_rating'] = $dest['rating'] ? (float)$dest['rating'] : null;
    }
    
    // Get total count
    $countQuery = "
        SELECT COUNT(DISTINCT d.id) as total
        FROM destinations d
        INNER JOIN reviews_ratings rr ON d.id = rr.destination_id
    ";
    $countStmt = $conn->prepare($countQuery);
    $countStmt->execute();
    $countResult = $countStmt->fetch(PDO::FETCH_ASSOC);
    $total = $countResult ? (int)$countResult['total'] : 0;
    
    // Type casting
    foreach ($destinations as &$dest) {
        $dest['id'] = (int)$dest['id'];
        $dest['user_id'] = (int)$dest['user_id'];
        $dest['latitude'] = $dest['latitude'] ? (float)$dest['latitude'] : null;
        $dest['longitude'] = $dest['longitude'] ? (float)$dest['longitude'] : null;
        $dest['rating'] = $dest['rating'] ? (float)$dest['rating'] : null;
        $dest['budget'] = $dest['budget'] ? (float)$dest['budget'] : null;
    }
    
    ApiResponse::success([
        'destinations' => $destinations,
        'total' => $total,
        'limit' => $limit,
        'offset' => $offset,
        'has_more' => ($offset + $limit) < $total
    ], "Destinations retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in explore.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in explore.php: " . $e->getMessage());
    ApiResponse::serverError("Server error");
}
?>
