<?php
/**
 * POST /api/memories/create.php
 * Create a new travel memory
 * 
 * Required JSON Body:
 *   - user_id: User ID
 *   - destination_id: Destination ID
 *   - title: Memory title
 *   - description: Memory description
 * 
 * Optional JSON Fields:
 *   - images: JSON array of image URLs
 *   - video_url: URL to video
 *   - visit_date: Date of memory (YYYY-MM-DD)
 * 
 * Response: Created memory object
 */

require_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Validation
    $required = ['user_id', 'destination_id', 'title', 'description'];
    foreach ($required as $field) {
        if (!isset($data[$field]) || empty($data[$field])) {
            ApiResponse::badRequest("Missing required field: $field");
        }
    }
    
    $user_id = (int)$data['user_id'];
    $destination_id = (int)$data['destination_id'];
    $title = $data['title'];
    $description = $data['description'];
    $images = isset($data['images']) ? json_encode($data['images']) : null;
    $video_url = $data['video_url'] ?? null;
    $visit_date = $data['visit_date'] ?? date('Y-m-d');
    
    // Verify destination belongs to user
    $destStmt = $conn->prepare("SELECT id FROM destinations WHERE id = ? AND user_id = ?");
    $destStmt->execute([$destination_id, $user_id]);
    
    if (!$destStmt->fetch()) {
        ApiResponse::notFound("Destination not found");
    }
    
    // Create memory
    $stmt = $conn->prepare("
        INSERT INTO travel_memories (user_id, destination_id, title, description, images, video_url, visit_date, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
    ");
    
    if ($stmt->execute([$user_id, $destination_id, $title, $description, $images, $video_url, $visit_date])) {
        $memory_id = $conn->lastInsertId();
        
        // Fetch and return created memory
        $fetchStmt = $conn->prepare("SELECT * FROM travel_memories WHERE id = ?");
        $fetchStmt->execute([$memory_id]);
        $memory = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        $memory['id'] = (int)$memory['id'];
        $memory['user_id'] = (int)$memory['user_id'];
        $memory['destination_id'] = (int)$memory['destination_id'];
        
        ApiResponse::created($memory, "Travel memory created successfully");
    } else {
        ApiResponse::serverError("Failed to create travel memory");
    }
    
} catch (PDOException $e) {
    error_log("Database error in create.php: " . $e->getMessage());
    ApiResponse::serverError("Database error");
} catch (Exception $e) {
    error_log("Error in create.php: " . $e->getMessage());
    ApiResponse::serverError("An unexpected error occurred");
}
?>
