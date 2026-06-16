<?php
/**
 * API Response Handler
 * Standardized JSON responses for all API endpoints
 */
class ApiResponse {
    // Set to true in development, false in production
    private static $debug = true;
    
    public static function success($data = null, $message = "Success", $code = 200) {
        http_response_code($code);
        echo json_encode([
            "success" => true,
            "message" => $message,
            "data" => $data,
            "timestamp" => date('Y-m-d H:i:s')
        ]);
        exit;
    }

    public static function error($message = "Error", $code = 400, $errors = null) {
        http_response_code($code);
        $response = [
            "success" => false,
            "message" => $message,
            "timestamp" => date('Y-m-d H:i:s')
        ];
        if ($errors) {
            $response["errors"] = $errors;
        }
        if (self::$debug && is_array($errors)) {
            $response["debug"] = $errors;
        }
        echo json_encode($response);
        exit;
    }

    public static function created($data = null, $message = "Resource created successfully") {
        self::success($data, $message, 201);
    }

    public static function badRequest($message = "Bad request", $errors = null) {
        self::error($message, 400, $errors);
    }

    public static function unauthorized($message = "Unauthorized") {
        self::error($message, 401);
    }

    public static function forbidden($message = "Forbidden") {
        self::error($message, 403);
    }

    public static function notFound($message = "Resource not found") {
        self::error($message, 404);
    }

    public static function serverError($message = "Server error", $debugInfo = null) {
        if (self::$debug && $debugInfo) {
            $message .= " [DEBUG: " . $debugInfo . "]";
        }
        self::error($message, 500);
    }
}
?>
