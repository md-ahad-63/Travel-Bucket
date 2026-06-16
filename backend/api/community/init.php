<?php
/**
 * GET/POST /api/community/init.php
 * Initialize community tables if they don't exist
 */

require_once __DIR__ . '/../init.php';

try {
    // Check if community_posts table exists
    $tableCheck = $conn->query("SHOW TABLES LIKE 'community_posts'")->rowCount();
    
    if ($tableCheck == 0) {
        // Create tables
        $conn->exec("
            CREATE TABLE IF NOT EXISTS community_posts (
              id INT AUTO_INCREMENT PRIMARY KEY,
              user_id INT NOT NULL,
              content LONGTEXT NOT NULL,
              image_url VARCHAR(255),
              likes_count INT DEFAULT 0,
              comments_count INT DEFAULT 0,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
              FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
              INDEX idx_user (user_id),
              INDEX idx_created (created_at)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        
        $conn->exec("
            CREATE TABLE IF NOT EXISTS community_post_comments (
              id INT AUTO_INCREMENT PRIMARY KEY,
              post_id INT NOT NULL,
              user_id INT NOT NULL,
              comment_text TEXT NOT NULL,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
              FOREIGN KEY (post_id) REFERENCES community_posts(id) ON DELETE CASCADE,
              FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
              INDEX idx_post (post_id),
              INDEX idx_user (user_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        
        $conn->exec("
            CREATE TABLE IF NOT EXISTS community_post_likes (
              id INT AUTO_INCREMENT PRIMARY KEY,
              post_id INT NOT NULL,
              user_id INT NOT NULL,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (post_id) REFERENCES community_posts(id) ON DELETE CASCADE,
              FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
              UNIQUE KEY unique_like (post_id, user_id),
              INDEX idx_post (post_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        
        ApiResponse::success([
            "tables_created" => true,
            "tables" => ["community_posts", "community_post_comments", "community_post_likes"]
        ], "Community tables created successfully");
    } else {
        ApiResponse::success([
            "tables_created" => false,
            "message" => "Community tables already exist"
        ], "Community tables verified");
    }
    
} catch (PDOException $e) {
    error_log("Error in community init: " . $e->getMessage());
    ApiResponse::serverError("Failed to initialize tables: " . $e->getMessage(), 500, [
        "error_code" => $e->getCode()
    ]);
} catch (Exception $e) {
    error_log("Error in community init: " . $e->getMessage());
    ApiResponse::serverError("Server error: " . $e->getMessage());
}
?>
