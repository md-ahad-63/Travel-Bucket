<?php
/**
 * GET /api/categories/get_all.php
 * Get all destination categories
 * 
 * Optional Parameters:
 *   - limit (GET): Number of results (default: 100, max: 500)
 *   - offset (GET): Offset for pagination (default: 0)
 * 
 * Response: Array of category objects
 */

include_once __DIR__ . '/../init.php';

try {
    $limit = min((int)($_GET['limit'] ?? 100), 500);
    $offset = (int)($_GET['offset'] ?? 0);
    
    // Fetch categories
    $query = "SELECT id, name, slug, description, icon, image FROM categories ORDER BY name ASC LIMIT " . $limit . " OFFSET " . $offset;
    
    $stmt = $conn->prepare($query);
    $stmt->execute();
    $categories = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $countStmt = $conn->prepare("SELECT COUNT(*) as total FROM categories");
    $countStmt->execute();
    $count = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Type cast
    foreach ($categories as &$cat) {
        $cat['id'] = (int)$cat['id'];
    }
    
    ApiResponse::success([
        'categories' => $categories,
        'total' => (int)$count,
        'limit' => $limit,
        'offset' => $offset,
        'has_more' => ($offset + $limit) < $count
    ], "Categories retrieved successfully");
    
} catch (PDOException $e) {
    error_log("Database error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("Failed to retrieve categories");
} catch (Exception $e) {
    error_log("Error in get_all.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
