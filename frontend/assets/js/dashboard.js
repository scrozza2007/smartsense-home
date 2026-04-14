/**
 * SmartSense Home - Dashboard JavaScript
 * 
 * Handles device management and data visualization
 * 
 * @version 1.0.0
 */

let currentDeviceId = null;
let dataRefreshInterval = null;

// Removed duplicate DOMContentLoaded - already added below with modal improvements

async function loadDevices() {
    try {
        const response = await API.devices.list();
        
        if (response.success) {
            displayDevices(response.data);
        }
    } catch (error) {
        console.error('Failed to load devices:', error);
    }
}

function displayDevices(devices) {
    const container = document.getElementById('devicesContainer');
    
    if (devices.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📱</div>
                <h3>No devices yet</h3>
                <p>Add your first ESP32 device to get started</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = devices.map(device => `
        <div class="device-card ${currentDeviceId === device.id ? 'active' : ''}" 
             onclick="selectDevice(${device.id})">
            <div class="device-header">
                <div class="device-name">${device.device_name}</div>
                <span class="device-status ${device.is_online ? 'status-online' : 'status-offline'}">
                    ${device.is_online ? 'Online' : 'Offline'}
                </span>
            </div>
            <div class="device-type">${device.device_type}</div>
            <div class="device-description">${device.description || 'No description'}</div>
            <div style="margin-top: 0.75rem; font-size: 0.75rem; color: var(--text-secondary);">
                ${device.last_seen ? 'Last seen: ' + getTimeSince(device.last_seen) : 'Never connected'}
            </div>
        </div>
    `).join('');
}

function selectDevice(deviceId) {
    currentDeviceId = deviceId;
    
    document.querySelectorAll('.device-card').forEach(card => {
        card.classList.remove('active');
    });
    
    event.currentTarget.classList.add('active');
    
    loadDeviceData(deviceId);
    
    if (dataRefreshInterval) {
        clearInterval(dataRefreshInterval);
    }
    dataRefreshInterval = setInterval(() => loadDeviceData(deviceId), 10000);
}

async function loadDeviceData(deviceId) {
    const container = document.getElementById('deviceDataContainer');
    
    if (!container) return;
    
    showLoading(container);
    
    try {
        const response = await API.devices.getData(deviceId);
        
        if (response.success) {
            displayDeviceData(response.data);
        }
    } catch (error) {
        container.innerHTML = `<div class="alert alert-error">Failed to load device data</div>`;
    }
}

function displayDeviceData(data) {
    const container = document.getElementById('deviceDataContainer');
    
    if (data.data.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📊</div>
                <h3>No data yet</h3>
                <p>Waiting for data from device...</p>
            </div>
        `;
        return;
    }
    
    const latestValues = {};
    data.data.forEach(item => {
        if (!latestValues[item.sensor_type]) {
            latestValues[item.sensor_type] = item;
        }
    });
    
    let html = `
        <div class="card">
            <div class="card-title">Latest Readings</div>
            <div class="devices-grid">
                ${Object.values(latestValues).map(item => `
                    <div class="card" style="text-align: center; border-left: 3px solid var(--primary-500);">
                        <div style="font-size: 2.5rem; font-weight: 700; color: var(--primary-600); letter-spacing: -0.03em;">
                            ${item.sensor_value}${item.unit ? '<span style="font-size: 1.25rem; font-weight: 500; color: var(--gray-500); margin-left: 4px;">' + item.unit + '</span>' : ''}
                        </div>
                        <div style="color: var(--gray-700); margin-top: 8px; font-weight: 500; font-size: 0.9375rem;">
                            ${item.sensor_type}
                        </div>
                        <div class="text-xs text-gray-500" style="margin-top: 4px;">
                            Updated ${getTimeSince(item.timestamp)}
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
        
        <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <div class="card-title" style="margin-bottom: 0;">Data History</div>
                <button id="refreshDataBtn" class="btn btn-secondary btn-sm" onclick="if(currentDeviceId) loadDeviceData(currentDeviceId)">
                    <span>↻ Refresh</span>
                </button>
            </div>
            <div style="overflow-x: auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Sensor Type</th>
                            <th>Value</th>
                            <th>Time</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.data.slice(0, 50).map(item => `
                            <tr>
                                <td><span style="display: inline-block; padding: 2px 8px; background: var(--gray-100); border-radius: 4px; font-size: 0.875rem;">${item.sensor_type}</span></td>
                                <td><strong style="color: var(--gray-900);">${item.sensor_value}${item.unit ? ' ' + item.unit : ''}</strong></td>
                                <td class="text-sm text-gray-600">${formatDate(item.timestamp)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            ${data.data.length > 50 ? `<div class="text-sm text-gray-500" style="margin-top: 12px; text-align: center;">Showing 50 most recent readings</div>` : ''}
        </div>
        
        <div class="card">
            <div class="card-title">Send Command to Device</div>
            <div class="command-form">
                <div style="flex: 1;">
                    <label class="form-label text-sm" for="commandType" style="margin-bottom: 6px;">Command Type</label>
                    <select id="commandType" class="form-input">
                        <option value="LED">LED Control</option>
                        <option value="RELAY">Relay Control</option>
                        <option value="RESET">System Reset</option>
                    </select>
                </div>
                <div style="flex: 1;">
                    <label class="form-label text-sm" for="commandValue" style="margin-bottom: 6px;">Value</label>
                    <input type="text" id="commandValue" class="form-input" placeholder="e.g., ON, OFF, TOGGLE">
                </div>
                <div style="flex: 0 0 auto; align-self: flex-end;">
                    <button id="sendCommandBtn" class="btn btn-primary" onclick="handleSendCommand()">
                        <span>Send Command</span>
                    </button>
                </div>
            </div>
            <div class="text-xs text-gray-500" style="margin-top: 12px;">
                💡 Commands are queued and executed when the device polls the server (every ~5 seconds)
            </div>
        </div>
    `;
    
    container.innerHTML = html;
}

async function handleSendCommand() {
    if (!currentDeviceId) {
        showAlert('Please select a device first', 'error');
        return;
    }
    
    const commandType = document.getElementById('commandType').value;
    const commandValue = document.getElementById('commandValue').value.trim();
    
    if (!commandValue) {
        showAlert('Please enter a command value', 'error');
        return;
    }
    
    // Disable button and show loading state
    const button = document.getElementById('sendCommandBtn');
    const originalText = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<span>Sending...</span>';
    
    try {
        const response = await API.devices.sendCommand(currentDeviceId, commandType, commandValue);
        
        if (response.success) {
            showAlert(`Command "${commandType} = ${commandValue}" sent successfully!`, 'success');
            document.getElementById('commandValue').value = '';
        }
    } catch (error) {
        showAlert(error.message || 'Failed to send command', 'error');
    } finally {
        // Re-enable button
        button.disabled = false;
        button.innerHTML = originalText;
    }
}

function openAddDeviceModal() {
    document.getElementById('addDeviceModal').classList.add('active');
    // Focus on first input
    setTimeout(() => {
        document.getElementById('newDeviceName').focus();
    }, 100);
}

function closeAddDeviceModal() {
    document.getElementById('addDeviceModal').classList.remove('active');
    document.getElementById('addDeviceForm').reset();
}

// Close modal when clicking outside
document.addEventListener('DOMContentLoaded', function() {
    loadDevices();
    
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    document.getElementById('addDeviceBtn').addEventListener('click', openAddDeviceModal);
    document.getElementById('closeModal').addEventListener('click', closeAddDeviceModal);
    document.getElementById('addDeviceForm').addEventListener('submit', handleAddDevice);
    
    // Close modal on backdrop click
    document.getElementById('addDeviceModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeAddDeviceModal();
        }
    });
    
    // Close modal with ESC key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            const modal = document.getElementById('addDeviceModal');
            if (modal.classList.contains('active')) {
                closeAddDeviceModal();
            }
        }
    });
    
    setInterval(loadDevices, 30000);
});

async function handleAddDevice(e) {
    e.preventDefault();
    
    const deviceName = document.getElementById('newDeviceName').value.trim();
    const deviceType = document.getElementById('newDeviceType').value;
    const description = document.getElementById('newDeviceDescription').value.trim();
    
    if (!deviceName) {
        showAlert('Please enter a device name', 'error');
        return;
    }
    
    // Disable form and show loading
    const button = e.target.querySelector('button[type="submit"]');
    const originalText = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<span>Creating...</span>';
    
    try {
        const response = await API.devices.create(deviceName, deviceType, description);
        
        if (response.success) {
            // Show success with custom styled modal
            showTokenModal(response.data.device_token, deviceName);
            closeAddDeviceModal();
            loadDevices();
        }
    } catch (error) {
        showAlert(error.message || 'Failed to add device', 'error');
        button.disabled = false;
        button.innerHTML = originalText;
    }
}

// Custom token display modal
function showTokenModal(token, deviceName) {
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 600px;">
            <div class="modal-header">
                <h2 class="modal-title">✓ Device Added Successfully!</h2>
                <button onclick="this.closest('.modal').remove()" class="close-modal">&times;</button>
            </div>
            <div style="margin-bottom: 20px;">
                <div class="alert alert-success" style="margin-bottom: 16px;">
                    "${deviceName}" has been added to your devices
                </div>
                <p style="color: var(--gray-600); margin-bottom: 16px; font-size: 0.9375rem;">
                    Save this device token for your ESP32 configuration. You won't be able to see it again!
                </p>
                <div style="background: var(--gray-50); border: 2px dashed var(--gray-300); border-radius: var(--radius-md); padding: 16px; font-family: 'Courier New', monospace; font-size: 0.875rem; word-break: break-all; color: var(--gray-800);">
                    ${token}
                </div>
            </div>
            <div style="display: flex; gap: 12px;">
                <button onclick="navigator.clipboard.writeText('${token}').then(() => showAlert('Token copied to clipboard!', 'success'))" class="btn btn-primary" style="flex: 1;">
                    Copy Token
                </button>
                <button onclick="this.closest('.modal').remove()" class="btn btn-secondary">
                    Close
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    
    // Auto focus on copy button
    modal.querySelector('.btn-primary').focus();
}

async function handleLogout() {
    try {
        await API.auth.logout();
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Logout error:', error);
        window.location.href = 'index.html';
    }
}
