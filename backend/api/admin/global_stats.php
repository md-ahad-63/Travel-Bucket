<?php
/**
 * GET /api/admin/global_stats.php
 * Fetch platform-wide statistics (Admin only)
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

    // Global Stats
    $stats = [];

    // Total Users
    $stats['total_users'] = (int)$conn->query("SELECT COUNT(*) FROM users")->fetchColumn();

    // Total Destinations
    $stats['total_destinations'] = (int)$conn->query("SELECT COUNT(*) FROM destinations")->fetchColumn();

    // Destinations by Status
    $stmt = $conn->query("SELECT status, COUNT(*) as count FROM destinations GROUP BY status");
    $stats['destinations_by_status'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($stats['destinations_by_status'] as &$item) {
        $item['count'] = (int)$item['count'];
    }

    // Popular Countries
    $stmt = $conn->query("SELECT country, COUNT(*) as count FROM destinations GROUP BY country ORDER BY count DESC LIMIT 5");
    $stats['popular_countries'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($stats['popular_countries'] as &$item) {
        $item['count'] = (int)$item['count'];
    }

    // Recent Activity (Users)
    $stmt = $conn->query("SELECT name, created_at FROM users ORDER BY created_at DESC LIMIT 5");
    $stats['recent_users'] = $stmt->fetchAll(PDO::FETCH_ASSOC);

    ApiResponse::success($stats);

} catch (Exception $e) {
    ApiResponse::serverError("Server error: " . $e->getMessage());
}
?>
