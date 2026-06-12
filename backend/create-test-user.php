<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once 'config/database.php';

try {
    $db = new Database();
    $conn = $db->getConnection();

    if (!$conn) {
        die("❌ Database connection failed");
    }

    // Check if test user already exists
    $check = $conn->prepare("SELECT id FROM users WHERE email = ?");
    $check->execute(["test@travel.com"]);
    
    if ($check->rowCount() > 0) {
        echo "✅ Test user already exists!<br>";
        echo "📧 Email: test@travel.com<br>";
        echo "🔑 Password: Test@123<br>";
        exit;
    }

    // Create test user
    $hashed_password = password_hash("Test@123", PASSWORD_BCRYPT);
    $stmt = $conn->prepare("
        INSERT INTO users (name, email, password, role, status) 
        VALUES (?, ?, ?, ?, ?)
    ");

    $stmt->execute([
        "Test User",
        "test@travel.com",
        $hashed_password,
        "user",
        "active"
    ]);

    $userId = $conn->lastInsertId();
    echo "✅ Test user created successfully!<br>";
    echo "📧 Email: test@travel.com<br>";
    echo "🔑 Password: Test@123<br>";
    echo "👤 User ID: $userId<br><br>";
    echo "ℹ️ Use these credentials to log in at: http://localhost:3000/signin";

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage();
}
?>
