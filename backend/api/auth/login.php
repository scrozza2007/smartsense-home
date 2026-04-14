<?php
/**
 * SmartSense Home - User Login API
 * 
 * Endpoint: POST /api/auth/login
 * 
 * Request Body:
 * {
 *   "username": "string",
 *   "password": "string"
 * }
 * 
 * @version 1.0.0
 */

require_once __DIR__ . '/../../includes/cors.php';
require_once __DIR__ . '/../../includes/functions.php';
require_once __DIR__ . '/../../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, 'Method not allowed', 405);
}

try {
    $input = getJsonInput();
    
    if (!$input) {
        sendResponse(false, null, 'Invalid JSON input', 400);
    }
    
    $missing = validateRequiredFields($input, ['username', 'password']);
    if (!empty($missing)) {
        sendResponse(false, null, 'Missing required fields: ' . implode(', ', $missing), 400);
    }
    
    $username = sanitizeInput($input['username']);
    $password = $input['password'];
    
    $database = new Database();
    $pdo = $database->getConnection();
    
    $stmt = $pdo->prepare("
        SELECT id, username, email, password_hash, is_active 
        FROM users 
        WHERE username = ? OR email = ?
    ");
    $stmt->execute([$username, $username]);
    
    $user = $stmt->fetch();
    
    if (!$user) {
        sendResponse(false, null, 'Invalid credentials', 401);
    }
    
    if (!$user['is_active']) {
        sendResponse(false, null, 'Account is disabled', 403);
    }
    
    if (!verifyPassword($password, $user['password_hash'])) {
        sendResponse(false, null, 'Invalid credentials', 401);
    }
    
    $stmt = $pdo->prepare("UPDATE users SET last_login = NOW() WHERE id = ?");
    $stmt->execute([$user['id']]);
    
    ensureSession();
    session_regenerate_id(true);
    
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['username'] = $user['username'];
    $_SESSION['email'] = $user['email'];
    $_SESSION['logged_in_at'] = time();
    
    sendResponse(true, [
        'user_id' => (int)$user['id'],
        'username' => $user['username'],
        'email' => $user['email']
    ], 'Login successful', 200);
    
} catch (Exception $e) {
    error_log("Login Error: " . $e->getMessage());
    sendResponse(false, null, 'Login failed', 500);
}
