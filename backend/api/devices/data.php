<?php
/**
 * SmartSense Home - Get Device Data API
 * 
 * Endpoint: GET /api/devices/data?device_id={id}&limit={limit}
 * 
 * Returns sensor data for a specific device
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
    $deviceId = isset($_GET['device_id']) ? (int)$_GET['device_id'] : 0;
    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 50;
    
    if ($deviceId <= 0) {
        sendResponse(false, null, 'Invalid device_id', 400);
    }
    
    if ($limit < 1 || $limit > 1000) {
        $limit = 50;
    }
    
    $userId = getCurrentUserId();
    
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Update offline status for all devices
    updateOfflineDevices($pdo);
    
    if (!verifyDeviceOwnership($pdo, $deviceId, $userId)) {
        sendResponse(false, null, 'Access denied', 403);
    }
    
    $stmt = $pdo->prepare("
        SELECT 
            sd.id,
            sd.sensor_type,
            sd.sensor_value,
            sd.unit,
            sd.timestamp
        FROM sensor_data sd
        WHERE sd.device_id = :device_id
        ORDER BY sd.timestamp DESC
        LIMIT :limit
    ");
    
    $stmt->bindValue(':device_id', $deviceId, PDO::PARAM_INT);
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->execute();
    $data = $stmt->fetchAll();
    
    foreach ($data as &$row) {
        $row['id'] = (int)$row['id'];
    }
    
    $stmt = $pdo->prepare("
        SELECT device_name, device_type, is_online, last_seen 
        FROM devices 
        WHERE id = ?
    ");
    $stmt->execute([$deviceId]);
    $device = $stmt->fetch();
    
    sendResponse(true, [
        'device' => $device,
        'data' => $data,
        'count' => count($data)
    ], 'Data retrieved successfully', 200);
    
} catch (Exception $e) {
    error_log("Get Device Data Error: " . $e->getMessage());
    sendResponse(false, null, 'Failed to retrieve data', 500);
}
