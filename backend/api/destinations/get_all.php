<?php
/**
 * GET /api/destinations/get_all.php
 * Fetch all destinations for a user with optional filtering
 */

include_once __DIR__ . '/../init.php';

try {
    $user_id = $_GET['user_id'] ?? null;
    if (!$user_id) ApiResponse::badRequest("Missing required parameter: user_id");
    if (!is_numeric($user_id)) ApiResponse::badRequest("Invalid user_id format");
    $user_id = (int)$user_id;

    $status = $_GET['status'] ?? null;
    $country = $_GET['country'] ?? null;
    $season = $_GET['season'] ?? null;
    $is_favorite = $_GET['is_favorite'] ?? null;
    $sort = $_GET['sort'] ?? 'created_at';
    $limit = min((int)($_GET['limit'] ?? 50), 100);
    $offset = (int)($_GET['offset'] ?? 0);

    $allowed_sorts = ['created_at', 'city', 'rating', 'budget'];
    if (!in_array($sort, $allowed_sorts)) $sort = 'created_at';

    $query = "SELECT * FROM destinations WHERE user_id = ?";
    $params = [$user_id];

    // Allow filtering by valid statuses
    if ($status && in_array($status, ['planned', 'visited', 'completed', 'cancelled'])) {
        $query .= " AND status = ?";
        $params[] = $status;
    }
    if ($country) {
        $query .= " AND country LIKE ?";
        $params[] = "%" . $country . "%";
    }
    if ($season) {
        $query .= " AND season = ?";
        $params[] = $season;
    }
    if ($is_favorite !== null && in_array($is_favorite, ['0', '1'])) {
        $query .= " AND is_favorite = ?";
        $params[] = (int)$is_favorite;
    }

    $query .= " ORDER BY " . $sort . " DESC LIMIT " . $limit . " OFFSET " . $offset;

    $stmt = $conn->prepare($query);
    $stmt->execute($params);
    $destinations = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $countQuery = "SELECT COUNT(*) as total FROM destinations WHERE user_id = ?";
    $countParams = [$user_id];
    if ($status && in_array($status, ['planned', 'visited', 'completed', 'cancelled'])) {
        $countQuery .= " AND status = ?";
        $countParams[] = $status;
    }
    if ($country) {
        $countQuery .= " AND country LIKE ?";
        $countParams[] = "%" . $country . "%";
    }
    if ($season) {
        $countQuery .= " AND season = ?";
        $countParams[] = $season;
    }
    if ($is_favorite !== null && in_array($is_favorite, ['0', '1'])) {
        $countQuery .= " AND is_favorite = ?";
        $countParams[] = (int)$is_favorite;
    }
    
    $countStmt = $conn->prepare($countQuery);
    $countStmt->execute($countParams);
    $count = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    foreach ($destinations as &$dest) {
        $dest['id'] = (int)$dest['id'];
        $dest['user_id'] = (int)$dest['user_id'];
        $dest['latitude'] = $dest['latitude'] ? (float)$dest['latitude'] : null;
        $dest['longitude'] = $dest['longitude'] ? (float)$dest['longitude'] : null;
        $dest['budget'] = (float)$dest['budget'];
        $dest['rating'] = $dest['rating'] ? (float)$dest['rating'] : null;
        $dest['is_favorite'] = (int)$dest['is_favorite'];
    }

    ApiResponse::success([
        'destinations' => $destinations,
        'total' => (int)$count,
        'limit' => $limit,
        'offset' => $offset,
        'has_more' => ($offset + $limit) < $count
    ], "Destinations retrieved successfully");

} catch (Exception $e) {
    error_log("Error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("Error retrieving destinations", substr($e->getMessage(), 0, 100));
}
?>
