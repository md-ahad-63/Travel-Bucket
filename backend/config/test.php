<?php

require_once "database.php";

$db = new Database();
$conn = $db->getConnection();

if($conn){
    echo "Database Connected Successfully!";
}else{
    echo "Connection Failed!";
}

?>