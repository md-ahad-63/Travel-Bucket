<?php
require_once 'config/database.php';

try {
    // Create database
    $server = new PDO('mysql:host=localhost', 'root', '');
    $server->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $server->exec("CREATE DATABASE IF NOT EXISTS travel_bucket CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    echo "✅ Database created or already exists<br>";

    // Connect to database
    $db = new Database();
    $conn = $db->getConnection();

    if (!$conn) {
        throw new Exception("Failed to connect to database");
    }

    // SQL for all tables
    $sql = <<<'SQL'
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      phone VARCHAR(20),
      profile_pic VARCHAR(255),
      bio TEXT,
      country VARCHAR(100),
      city VARCHAR(100),
      is_verified TINYINT(1) DEFAULT 0,
      verification_token VARCHAR(255),
      reset_token VARCHAR(255),
      reset_expires DATETIME,
      role ENUM('user', 'admin') DEFAULT 'user',
      status ENUM('active', 'inactive', 'blocked') DEFAULT 'active',
      last_login DATETIME,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_email (email),
      INDEX idx_role (role),
      INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS destinations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      city VARCHAR(100) NOT NULL,
      country VARCHAR(100) NOT NULL,
      latitude DECIMAL(10, 8),
      longitude DECIMAL(11, 8),
      budget VARCHAR(50),
      budget_type ENUM('low', 'medium', 'high'),
      travel_type VARCHAR(50),
      priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
      season VARCHAR(50),
      image_url TEXT,
      gallery_images JSON,
      notes TEXT,
      rating INT,
      is_favorite TINYINT(1) DEFAULT 0,
      status ENUM('planned', 'visited', 'completed', 'cancelled') DEFAULT 'planned',
      visit_date DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_user_id (user_id),
      INDEX idx_country (country),
      INDEX idx_status (status),
      INDEX idx_is_favorite (is_favorite)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS travel_plans (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      name VARCHAR(150) NOT NULL,
      description TEXT,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      budget DECIMAL(10, 2),
      destinations_count INT DEFAULT 0,
      cover_image VARCHAR(255),
      is_public TINYINT(1) DEFAULT 0,
      status ENUM('planning', 'ongoing', 'completed') DEFAULT 'planning',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_user_id (user_id),
      INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS travel_plan_destinations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      plan_id INT NOT NULL,
      destination_id INT NOT NULL,
      visit_order INT,
      start_date DATE,
      end_date DATE,
      daily_budget DECIMAL(10, 2),
      activities TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (plan_id) REFERENCES travel_plans(id) ON DELETE CASCADE,
      FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
      INDEX idx_plan_id (plan_id),
      INDEX idx_destination_id (destination_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS reviews_ratings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      destination_id INT NOT NULL,
      user_id INT NOT NULL,
      rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
      review_text TEXT,
      visit_date DATE,
      helpful_count INT DEFAULT 0,
      images JSON,
      is_verified_traveler TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_destination_id (destination_id),
      INDEX idx_user_id (user_id),
      INDEX idx_rating (rating)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS travel_memories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      destination_id INT NOT NULL,
      user_id INT NOT NULL,
      title VARCHAR(150),
      description TEXT,
      images JSON,
      video_url VARCHAR(255),
      visit_date DATE,
      favorite TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_destination_id (destination_id),
      INDEX idx_user_id (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS categories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL UNIQUE,
      slug VARCHAR(100) NOT NULL UNIQUE,
      description TEXT,
      icon VARCHAR(100),
      image VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_slug (slug)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS destination_categories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      destination_id INT NOT NULL,
      category_id INT NOT NULL,
      FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
      UNIQUE KEY unique_dest_cat (destination_id, category_id),
      INDEX idx_category_id (category_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS shared_destinations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      destination_id INT NOT NULL,
      shared_by INT NOT NULL,
      shared_with_email VARCHAR(150) NOT NULL,
      shared_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      viewed_at DATETIME,
      FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
      FOREIGN KEY (shared_by) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_destination_id (destination_id),
      INDEX idx_shared_with_email (shared_with_email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS notifications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      type VARCHAR(50),
      title VARCHAR(150),
      message TEXT,
      related_id INT,
      is_read TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_user_id (user_id),
      INDEX idx_is_read (is_read),
      INDEX idx_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT,
      action VARCHAR(100),
      entity_type VARCHAR(50),
      entity_id INT,
      description TEXT,
      ip_address VARCHAR(45),
      user_agent TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_user_id (user_id),
      INDEX idx_created_at (created_at),
      INDEX idx_action (action)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS travel_statistics (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      countries_visited INT DEFAULT 0,
      cities_visited INT DEFAULT 0,
      destinations_planned INT DEFAULT 0,
      total_trips INT DEFAULT 0,
      total_budget_spent DECIMAL(12, 2) DEFAULT 0,
      avg_trip_duration INT DEFAULT 0,
      longest_trip INT DEFAULT 0,
      last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE KEY unique_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SQL;

    // Execute all SQL statements
    $conn->exec($sql);
    echo "✅ All tables created successfully<br>";

    echo "<br><strong>Database setup completed!</strong><br>";
    echo "Total tables created: 12<br>";
    echo "<ul>
      <li>users</li>
      <li>destinations</li>
      <li>travel_plans</li>
      <li>travel_plan_destinations</li>
      <li>reviews_ratings</li>
      <li>travel_memories</li>
      <li>categories</li>
      <li>destination_categories</li>
      <li>shared_destinations</li>
      <li>notifications</li>
      <li>activity_logs</li>
      <li>travel_statistics</li>
    </ul>";

} catch (PDOException $e) {
    echo "❌ Database Error: " . htmlspecialchars($e->getMessage());
    exit;
} catch (Exception $e) {
    echo "❌ Error: " . htmlspecialchars($e->getMessage());
    exit;
}
