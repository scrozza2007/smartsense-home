<?php
/**
 * SmartSense Home - List User Devices API
 * 
 * Endpoint: GET /api/devices/list
 * 
 * Returns all devices belonging to the authenticated user
 * 
 * @version 1.0.0
 */

require_once __DIR__ . '/../../includes/cors.php';
require_once __DIR__ . '/../../includes/functions.php';
require_once __DIR__ . '/../../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendResponse(false, null, 'Method not allowed', 405);
}

requireAuth();

try {
    $userId = getCurrentUserId();
    
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Update offline status for all devices
    updateOfflineDevices($pdo);
    
    $stmt = $pdo->prepare("
        SELECT 
            d.id,
            d.device_name,
            d.device_type,
            d.description,
            d.is_online,
            d.last_seen,
            d.created_at,
            COUNT(DISTINCT sd.id) as data_count,
            MAX(sd.timestamp) as last_data_time
        FROM devices d
        LEFT JOIN sensor_data sd ON d.id = sd.device_id
        WHERE d.user_id = ?
        GROUP BY d.id
        ORDER BY d.created_at DESC
    ");
    
    $stmt->execute([$userId]);
    $devices = $stmt->fetchAll();
    
    foreach ($devices as &$device) {
        $device['id'] = (int)$device['id'];
        $device['is_online'] = (bool)$device['is_online'];
        $device['data_count'] = (int)$device['data_count'];
    }
    
    sendResponse(true, $devices, 'Devices retrieved successfully', 200);
    
} catch (Exception $e) {
    error_log("List Devices Error: " . $e->getMessage());
    sendResponse(false, null, 'Failed to retrieve devices', 500);
}
