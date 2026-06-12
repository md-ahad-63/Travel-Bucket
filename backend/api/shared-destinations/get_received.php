<?php
/**
 * GET /api/shared-destinations/get_received.php
 * Get all destinations shared WITH a user (by their email)
 * 
 * Required Parameters:
 *   - email (GET): User's email address
 * 
 * Optional Parameters:
 *   - limit (GET): Number of results (default: 50, max: 100)
 *   - offset (GET): Offset for pagination (default: 0)
 * 
 * Response: Array of shared destination objects
 */

include_once __DIR__ . '/../init.php';

try {
    $email = $_GET['email'] ?? null;
    $limit = min((int)($_GET['limit'] ?? 50), 100);
    $offset = (int)($_GET['offset'] ?? 0);
    
    // Validation
    if (!$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        ApiResponse::badRequest("Missing or invalid email parameter");
    }
    
    // Fetch shared destinations received by this email
    $query = "
        SELECT 
            sd.id,
            sd.destination_id,
            sd.shared_by,
            sd.shared_with_email,
            sd.shared_at,
            sd.viewed_at,
            d.city,
            d.country,
            d.image_url,
            d.status,
            d.rating,
            d.budget,
            d.user_id as destination_owner_id,
            u.name as shared_by_name,
            u.email as shared_by_email,
            u.profile_pic as shared_by_pic
        FROM shared_destinations sd
        JOIN destinations d ON sd.destination_id = d.id
        JOIN users u ON sd.shared_by = u.id
        WHERE sd.shared_with_email = ?
        ORDER BY sd.shared_at DESC
        LIMIT " . $limit . " OFFSET " . $offset . "
    ";
    
    $stmt = $conn->prepare($query);
    $stmt->execute([$email]);
    $shares = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $countStmt = $conn->prepare("SELECT COUNT(*) as total FROM shared_destinations WHERE shared_with_email = ?");
    $countStmt->execute([$email]);
    $count = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Type cast
    foreach ($shares as &$share) {
        $share['id'] = (int)$share['id'];
        $share['destination_id'] = (int)$share['destination_id'];
        $share['shared_by'] = (int)$share['shared_by'];
        $share['destination_owner_id'] = (int)$share['destination_owner_id'];
        $share['rating'] = $share['rating'] ? (float)$share['rating'] : null;
        $share['budget'] = $share['budget'] ? (float)$share['budget'] : null;
    }
    
    ApiResponse::success([
        'shares' => $shares,
        'total' => (int)$count,
        'limit' => $limit,
        'offset' => $offset,
        'has_more' => ($offset + $limit) < $count
    ], "Received shared destinations retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_received.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve shared destinations");
} catch (Exception $e) {
    error_log("Error in get_received.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
