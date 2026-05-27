/**
 * SmartSense Home - Authentication JavaScript
 * 
 * Handles login and registration forms
 * 
 * @version 1.0.0
 */

document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
});

async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    const messageDiv = document.getElementById('message');
    
    if (!username || !password) {
        showMessage('Please fill in all fields', 'error', messageDiv);
        return;
    }
    
    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging in...';
    
    try {
        const response = await API.auth.login(username, password);
        
        if (response.success) {
            showMessage('Login successful! Redirecting...', 'success', messageDiv);
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        } else {
            showMessage(response.message || 'Login failed', 'error', messageDiv);
        }
    } catch (error) {
        showMessage(error.message || 'Login failed', 'error', messageDiv);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    const messageDiv = document.getElementById('message');
    
    if (!username || !email || !password || !confirmPassword) {
        showMessage('Please fill in all fields', 'error', messageDiv);
        return;
    }
    
    if (password !== confirmPassword) {
        showMessage('Passwords do not match', 'error', messageDiv);
        return;
    }
    
    if (password.length < 6) {
        showMessage('Password must be at least 6 characters', 'error', messageDiv);
        return;
    }
    
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';
    
    try {
        const response = await API.auth.register(username, email, password);
        
        if (response.success) {
            showMessage('Registration successful! Redirecting to login...', 'success', messageDiv);
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
        } else {
            showMessage(response.message || 'Registration failed', 'error', messageDiv);
        }
    } catch (error) {
        showMessage(error.message || 'Registration failed', 'error', messageDiv);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

function showMessage(message, type, container) {
    container.className = `alert alert-${type}`;
    container.textContent = message;
    container.hidden = false;
}
