<?php
/**
 * SmartSense Home - User Registration API
 * 
 * Endpoint: POST /api/auth/register
 * 
 * Request Body:
 * {
 *   "username": "string",
 *   "email": "string",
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
    
    $missing = validateRequiredFields($input, ['username', 'email', 'password']);
    if (!empty($missing)) {
        sendResponse(false, null, 'Missing required fields: ' . implode(', ', $missing), 400);
    }
    
    $username = sanitizeInput($input['username']);
    $email = sanitizeInput($input['email']);
    $password = $input['password'];
    
    if (!validateUsername($username)) {
        sendResponse(false, null, 'Username must be 3-50 characters (alphanumeric and underscore only)', 400);
    }
    
    if (!validateEmail($email)) {
        sendResponse(false, null, 'Invalid email format', 400);
    }
    
    if (!validatePassword($password)) {
        sendResponse(false, null, 'Password must be at least 6 characters', 400);
    }
    
    $database = new Database();
    $pdo = $database->getConnection();
    
    $stmt = $pdo->prepare("SELECT id FROM users WHERE username = ? OR email = ?");
    $stmt->execute([$username, $email]);
    
    if ($stmt->fetch()) {
        sendResponse(false, null, 'Username or email already exists', 409);
    }
    
    $passwordHash = hashPassword($password);
    
    $stmt = $pdo->prepare("
        INSERT INTO users (username, email, password_hash) 
        VALUES (?, ?, ?)
    ");
    
    $stmt->execute([$username, $email, $passwordHash]);
    
    $userId = $pdo->lastInsertId();
    
    sendResponse(true, [
        'user_id' => (int)$userId,
        'username' => $username,
        'email' => $email
    ], 'Registration successful', 201);
    
} catch (Exception $e) {
    error_log("Registration Error: " . $e->getMessage());
    sendResponse(false, null, 'Registration failed', 500);
}
