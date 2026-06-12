<?php
/**
 * GET /api/admin/all_destinations.php
 * Fetch all destinations from all users (Admin only)
 */

require_once __DIR__ . '/../init.php';

try {
    $admin_id = $_GET['admin_id'] ?? null;

    if (!$admin_id || !is_numeric($admin_id)) {
        ApiResponse::badRequest("Missing or invalid admin_id");
    }

    global $conn;

    // Verify admin
    $stmt = $conn->prepare("SELECT role FROM users WHERE id = ?");
    $stmt->execute([(int)$admin_id]);
    $admin = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$admin || $admin['role'] !== 'admin') {
        ApiResponse::forbidden("Unauthorized");
    }

    // Fetch all destinations with coords
    $stmt = $conn->query("SELECT id, city, country, latitude, longitude, status FROM destinations WHERE latitude IS NOT NULL AND longitude IS NOT NULL");
    $destinations = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($destinations as &$dest) {
        $dest['id'] = (int)$dest['id'];
        $dest['latitude'] = (float)$dest['latitude'];
        $dest['longitude'] = (float)$dest['longitude'];
    }

    ApiResponse::success($destinations);

} catch (Exception $e) {
    ApiResponse::serverError("Server error: " . $e->getMessage());
}
?>
