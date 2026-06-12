<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");
echo json_encode(["status" => "success", "message" => "CORS is working if you can see this"]);
?>