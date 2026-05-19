<?php
/**
 * SmartSense Home - Utility Functions
 * 
 * Common functions used across the application
 * 
 * @version 1.0.0
 */

/**
 * Send JSON response
 */
function sendResponse($success, $data = null, $message = '', $statusCode = 200) {
    http_response_code($statusCode);
    header('Content-Type: application/json');
    
    $response = [
        'success' => $success,
        'message' => $message
    ];
    
    if ($data !== null) {
        $response['data'] = $data;
    }
    
    echo json_encode($response, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

/**
 * Validate email format
 */
function validateEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

/**
 * Validate username (alphanumeric + underscore, 3-50 chars)
 */
function validateUsername($username) {
    return preg_match('/^[a-zA-Z0-9_]{3,50}$/', $username);
}

/**
 * Validate password strength (min 6 chars)
 */
function validatePassword($password) {
    return strlen($password) >= 6;
}

/**
 * Generate secure random token
 */
function generateToken($length = 32) {
    return bin2hex(random_bytes($length));
}

/**
 * Hash password
 */
function hashPassword($password) {
    return password_hash($password, PASSWORD_BCRYPT, ['cost' => 10]);
}

/**
 * Verify password
 */
function verifyPassword($password, $hash) {
    return password_verify($password, $hash);
}

/**
 * Start session if not already started
 */
function ensureSession() {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
}

/**
 * Check if user is logged in
 */
function isLoggedIn() {
    ensureSession();
    return isset($_SESSION['user_id']) && !empty($_SESSION['user_id']);
}

/**
 * Get current user ID from session
 */
function getCurrentUserId() {
    ensureSession();
    return $_SESSION['user_id'] ?? null;
}

/**
 * Require authentication (use in protected endpoints)
 */
function requireAuth() {
    if (!isLoggedIn()) {
        sendResponse(false, null, 'Authentication required', 401);
    }
}

/**
 * Verify device ownership
 */
function verifyDeviceOwnership($pdo, $deviceId, $userId) {
    $stmt = $pdo->prepare("SELECT id FROM devices WHERE id = ? AND user_id = ?");
    $stmt->execute([$deviceId, $userId]);
    return $stmt->fetch() !== false;
}

/**
 * Get device by token (for ESP32 API)
 */
function getDeviceByToken($pdo, $token) {
    $stmt = $pdo->prepare("
        SELECT d.*, u.id as user_id 
        FROM devices d 
        JOIN users u ON d.user_id = u.id 
        WHERE d.device_token = ? AND u.is_active = 1
    ");
    $stmt->execute([$token]);
    return $stmt->fetch();
}

/**
 * Update device last seen timestamp
 */
function updateDeviceLastSeen($pdo, $deviceId) {
    $stmt = $pdo->prepare("UPDATE devices SET is_online = 1, last_seen = NOW() WHERE id = ?");
    $stmt->execute([$deviceId]);
}

/**
 * Set devices offline if they haven't been seen for 2 minutes
 */
function updateOfflineDevices($pdo) {
    $stmt = $pdo->prepare("UPDATE devices SET is_online = 0 WHERE is_online = 1 AND last_seen < DATE_SUB(NOW(), INTERVAL 2 MINUTE)");
    $stmt->execute();
}

/**
 * Sanitize input string
 */
function sanitizeInput($input) {
    return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
}

/**
 * Get JSON input from request body
 */
function getJsonInput() {
    $input = file_get_contents('php://input');
    return json_decode($input, true);
}

/**
 * Validate required fields in array
 */
function validateRequiredFields($data, $requiredFields) {
    $missing = [];
    foreach ($requiredFields as $field) {
        if (!isset($data[$field]) || empty(trim($data[$field]))) {
            $missing[] = $field;
        }
    }
    return $missing;
}

/**
 * Log error to file (optional, for debugging)
 */
function logError($message) {
    $logFile = __DIR__ . '/../logs/error.log';
    $timestamp = date('Y-m-d H:i:s');
    error_log("[$timestamp] $message\n", 3, $logFile);
}
