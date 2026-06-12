<?php
/**
 * POST /api/admin/create_user.php
 * Create a new user account (Admin only)
 * 
 * Required JSON Body:
 *   - admin_id: Admin user ID
 *   - name: Full name
 *   - email: Email address
 *   - password: Plain text password (will be hashed)
 *   - phone: Phone number (optional)
 *   - role: 'user' or 'admin'
 * 
 * Response: Created user object
 */

require_once __DIR__ . '/../init.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Verify admin
    $admin_id = (int)($data['admin_id'] ?? 0);
    if (!$admin_id) {
        ApiResponse::badRequest("Missing admin_id");
    }
    
    $adminStmt = $conn->prepare("SELECT role FROM users WHERE id = ?");
    $adminStmt->execute([$admin_id]);
    $admin = $adminStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$admin || $admin['role'] !== 'admin') {
        ApiResponse::forbidden("Only admins can create users");
    }
    
    // Validate required fields
    $required = ['name', 'email', 'password'];
    foreach ($required as $field) {
        if (!isset($data[$field]) || empty(trim($data[$field]))) {
            ApiResponse::badRequest("Missing required field: $field");
        }
    }
    
    $name = trim($data['name']);
    $email = trim(strtolower($data['email']));
    $password = $data['password'];
    $phone = trim($data['phone'] ?? '');
    $role = in_array($data['role'] ?? 'user', ['user', 'admin']) ? $data['role'] : 'user';
    
    // Validate email format
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        ApiResponse::badRequest("Invalid email format");
    }
    
    // Check if email already exists
    $emailStmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
    $emailStmt->execute([$email]);
    
    if ($emailStmt->fetch()) {
        ApiResponse::conflict("Email already registered");
    }
    
    // Hash password
    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
    
    // Create user
    $insertStmt = $conn->prepare("
        INSERT INTO users (name, email, password, phone, role, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'active', NOW(), NOW())
    ");
    
    $success = $insertStmt->execute([
        $name,
        $email,
        $hashedPassword,
        $phone,
        $role
    ]);
    
    if ($success) {
        $userId = $conn->lastInsertId();
        
        // Fetch and return user
        $fetchStmt = $conn->prepare("
            SELECT id, name, email, phone, role, status, created_at, last_login
            FROM users WHERE id = ?
        ");
        $fetchStmt->execute([$userId]);
        $newUser = $fetchStmt->fetch(PDO::FETCH_ASSOC);
        
        if ($newUser) {
            $newUser['id'] = (int)$newUser['id'];
            ApiResponse::created($newUser, "User created successfully!");
        } else {
            ApiResponse::created(["id" => $userId], "User created!");
        }
    } else {
        $errors = $insertStmt->errorInfo();
        error_log("DB Error in create_user.php: " . json_encode($errors));
        ApiResponse::serverError("Failed to create user", "Database error");
    }
    
} catch (Exception $e) {
    error_log("Exception in create_user.php: " . $e->getMessage());
    ApiResponse::serverError("Server error", substr($e->getMessage(), 0, 100));
}
?>
