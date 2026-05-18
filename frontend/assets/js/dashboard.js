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
            <div class="card-title" style="display: flex; justify-content: center; width: 100%; text-align: center;">Latest Readings</div>
            <div style="display: flex; justify-content: center; flex-wrap: wrap; gap: 25px; margin-bottom: 0; width: 100%;">
                ${Object.values(latestValues).map(item => `
                    <div class="value-card" style="min-width: 280px; max-width: 350px; flex: 1;">
                        <div class="value-text">
                            ${item.sensor_value}${item.unit ? '<span style="font-size: 1.25rem; font-weight: 500; color: var(--text-muted); margin-left: 4px;">' + item.unit + '</span>' : ''}
                        </div>
                        <div class="value-label">
                            ${item.sensor_type.toUpperCase()}
                        </div>
                        <div style="color: var(--text-muted); font-size: 0.8rem; margin-top: 8px;">
                            Updated ${getTimeSince(item.timestamp)}
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
        
        <div style="display: flex; flex-wrap: wrap; gap: 25px; width: 100%; margin-top: 25px;">
            <div class="card" style="flex: 1; min-width: 320px; margin-bottom: 0;">
                <div class="card-title" style="display: flex; justify-content: space-between; align-items: center;">
                    <span>Temperature History (°C)</span>
                    <button class="btn btn-secondary btn-sm" onclick="if(currentDeviceId) loadDeviceData(currentDeviceId)">
                        <span>↻</span>
                    </button>
                </div>
                <div style="position: relative; height: 260px; width: 100%;">
                    <canvas id="tempChart"></canvas>
                </div>
            </div>
            <div class="card" style="flex: 1; min-width: 320px; margin-bottom: 0;">
                <div class="card-title" style="display: flex; justify-content: space-between; align-items: center;">
                    <span>Humidity History (%)</span>
                    <button class="btn btn-secondary btn-sm" onclick="if(currentDeviceId) loadDeviceData(currentDeviceId)">
                        <span>↻</span>
                    </button>
                </div>
                <div style="position: relative; height: 260px; width: 100%;">
                    <canvas id="humidityChart"></canvas>
                </div>
            </div>
        </div>
    `;

    container.innerHTML = html;
    initCharts(data.data);
}

let tempChartInstance = null;
let humidityChartInstance = null;

function formatTimeLabel(dateString) {
    const d = new Date(dateString);
    return d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

function initCharts(sensorData) {
    // Reverse the data to show it chronologically (oldest to newest)
    const tempData = sensorData
        .filter(item => item.sensor_type.toLowerCase().includes('temp'))
        .reverse();

    const humidityData = sensorData
        .filter(item => item.sensor_type.toLowerCase().includes('umid') || item.sensor_type.toLowerCase().includes('humid'))
        .reverse();

    if (tempChartInstance) tempChartInstance.destroy();
    if (humidityChartInstance) humidityChartInstance.destroy();

    const tempCanvas = document.getElementById('tempChart');
    if (tempCanvas && tempData.length > 0) {
        const tempCtx = tempCanvas.getContext('2d');
        tempChartInstance = new Chart(tempCtx, {
            type: 'line',
            data: {
                labels: tempData.map(item => formatTimeLabel(item.timestamp)),
                datasets: [{
                    label: 'Temperature (°C)',
                    data: tempData.map(item => parseFloat(item.sensor_value)),
                    borderColor: '#ec4899',
                    backgroundColor: 'rgba(236, 72, 153, 0.05)',
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 3,
                    pointBackgroundColor: '#ec4899',
                    pointBorderColor: 'rgba(255, 255, 255, 0.8)',
                    pointHoverRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 42, 0.95)',
                        titleColor: '#f8fafc',
                        bodyColor: '#f8fafc',
                        borderColor: 'rgba(255, 255, 255, 0.1)',
                        borderWidth: 1,
                        padding: 10,
                        cornerRadius: 8
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.03)' },
                        ticks: { color: '#cbd5e1', font: { family: "'Inter', sans-serif", size: 11, weight: '500' } }
                    },
                    y: {
                        grid: { color: 'rgba(255, 255, 255, 0.03)' },
                        ticks: { color: '#cbd5e1', font: { family: "'Inter', sans-serif", size: 11, weight: '500' } }
                    }
                }
            }
        });
    }

    const humidityCanvas = document.getElementById('humidityChart');
    if (humidityCanvas && humidityData.length > 0) {
        const humidityCtx = humidityCanvas.getContext('2d');
        humidityChartInstance = new Chart(humidityCtx, {
            type: 'line',
            data: {
                labels: humidityData.map(item => formatTimeLabel(item.timestamp)),
                datasets: [{
                    label: 'Humidity (%)',
                    data: humidityData.map(item => parseFloat(item.sensor_value)),
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.05)',
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 3,
                    pointBackgroundColor: '#3b82f6',
                    pointBorderColor: 'rgba(255, 255, 255, 0.8)',
                    pointHoverRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 42, 0.95)',
                        titleColor: '#f8fafc',
                        bodyColor: '#f8fafc',
                        borderColor: 'rgba(255, 255, 255, 0.1)',
                        borderWidth: 1,
                        padding: 10,
                        cornerRadius: 8
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.03)' },
                        ticks: { color: '#cbd5e1', font: { family: "'Inter', sans-serif", size: 11, weight: '500' } }
                    },
                    y: {
                        grid: { color: 'rgba(255, 255, 255, 0.03)' },
                        ticks: { 
                            color: '#cbd5e1', 
                            stepSize: 0.5,
                            font: { family: "'Inter', sans-serif", size: 11, weight: '500' } 
                        }
                    }
                }
            }
        });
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
document.addEventListener('DOMContentLoaded', function () {
    loadDevices();

    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    document.getElementById('addDeviceBtn').addEventListener('click', openAddDeviceModal);
    document.getElementById('closeModal').addEventListener('click', closeAddDeviceModal);
    document.getElementById('addDeviceForm').addEventListener('submit', handleAddDevice);

    // Close modal on backdrop click
    document.getElementById('addDeviceModal').addEventListener('click', function (e) {
        if (e.target === this) {
            closeAddDeviceModal();
        }
    });

    // Close modal with ESC key
    document.addEventListener('keydown', function (e) {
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
                <p style="color: var(--text-muted); margin-bottom: 16px; font-size: 0.9375rem;">
                    Save this device token for your ESP32 configuration. You won't be able to see it again!
                </p>
                <div style="background: rgba(0,0,0,0.3); border: 1px solid var(--glass-border); border-radius: var(--radius-md); padding: 16px; font-family: 'Courier New', monospace; font-size: 0.875rem; word-break: break-all; color: var(--primary-color);">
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
