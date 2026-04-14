<?php
/**
 * SmartSense Home - User Logout API
 * 
 * Endpoint: POST /api/auth/logout
 * 
 * @version 1.0.0
 */

require_once __DIR__ . '/../../includes/cors.php';
require_once __DIR__ . '/../../includes/functions.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, 'Method not allowed', 405);
}

try {
    ensureSession();
    
    $_SESSION = [];
    
    if (isset($_COOKIE[session_name()])) {
        setcookie(session_name(), '', time() - 3600, '/');
    }
    
    session_destroy();
    
    sendResponse(true, null, 'Logout successful', 200);
    
} catch (Exception $e) {
    error_log("Logout Error: " . $e->getMessage());
    sendResponse(false, null, 'Logout failed', 500);
}
