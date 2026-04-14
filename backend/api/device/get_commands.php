<?php
/**
 * SmartSense Home - ESP32 Get Commands API
 * 
 * Endpoint: GET /api/device/get_commands
 * 
 * Request Headers:
 *   Device-Token: {device_token}
 * 
 * Returns pending commands for the device
 * 
 * @version 1.0.0
 */

require_once __DIR__ . '/../../includes/cors.php';
require_once __DIR__ . '/../../includes/functions.php';
require_once __DIR__ . '/../../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendResponse(false, null, 'Method not allowed', 405);
}

try {
    $headers = getallheaders();
    $deviceToken = $headers['Device-Token'] ?? $headers['device-token'] ?? null;
    
    if (!$deviceToken) {
        sendResponse(false, null, 'Device token required', 401);
    }
    
    $database = new Database();
    $pdo = $database->getConnection();
    
    $device = getDeviceByToken($pdo, $deviceToken);
    
    if (!$device) {
        sendResponse(false, null, 'Invalid device token', 401);
    }
    
    $stmt = $pdo->prepare("
        SELECT id, command_type, command_value, created_at
        FROM commands
        WHERE device_id = ? AND status = 'pending'
        ORDER BY created_at ASC
        LIMIT 10
    ");
    
    $stmt->execute([$device['id']]);
    $commands = $stmt->fetchAll();
    
    foreach ($commands as &$command) {
        $command['id'] = (int)$command['id'];
    }
    
    updateDeviceLastSeen($pdo, $device['id']);
    
    sendResponse(true, [
        'device_id' => (int)$device['id'],
        'commands' => $commands,
        'count' => count($commands)
    ], 'Commands retrieved', 200);
    
} catch (Exception $e) {
    error_log("ESP32 Get Commands Error: " . $e->getMessage());
    sendResponse(false, null, 'Failed to retrieve commands', 500);
}
