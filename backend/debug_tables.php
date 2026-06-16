<?php
/**
 * Debug script to check destinations table structure
 */

require_once __DIR__ . '/config/database.php';

try {
    $db = new Database();
    $conn = $db->getConnection();
    
    // Get table columns
    $stmt = $conn->query("DESCRIBE destinations");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo "<h2>Destinations Table Columns:</h2>";
    echo "<pre>";
    foreach ($columns as $col) {
        echo $col['Field'] . " - " . $col['Type'] . "\n";
    }
    echo "</pre>";
    
    // Check if description column exists
    $checkDesc = $conn->query("DESCRIBE destinations description");
    if ($checkDesc->rowCount() > 0) {
        echo "<p style='color: red;'>❌ 'description' column EXISTS - should be removed</p>";
    } else {
        echo "<p style='color: green;'>✅ 'description' column does NOT exist - GOOD</p>";
    }
    
    // Check if notes column exists
    $checkNotes = $conn->query("DESCRIBE destinations notes");
    if ($checkNotes->rowCount() > 0) {
        echo "<p style='color: green;'>✅ 'notes' column EXISTS - GOOD</p>";
    } else {
        echo "<p style='color: red;'>❌ 'notes' column does NOT exist - BAD</p>";
    }
    
    // Show users table structure
    echo "<h2>Users Table Columns:</h2>";
    echo "<pre>";
    $userStmt = $conn->query("DESCRIBE users");
    $userColumns = $userStmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($userColumns as $col) {
        echo $col['Field'] . " - " . $col['Type'] . "\n";
    }
    echo "</pre>";
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
?>
