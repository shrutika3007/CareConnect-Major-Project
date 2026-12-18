// Authentication JavaScript
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const messageModal = document.getElementById('messageModal');
    const messageContent = document.getElementById('messageContent');
    const closeModal = document.querySelector('.close');

    // Close modal when clicking X
    closeModal.addEventListener('click', function() {
        messageModal.style.display = 'none';
    });

    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target === messageModal) {
            messageModal.style.display = 'none';
        }
    });

    // Show message modal
    function showMessage(message, type = 'info') {
        messageContent.innerHTML = `
            <div class="message ${type}">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                ${message}
            </div>
        `;
        messageModal.style.display = 'block';
    }

    // Login form submission
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitBtn = loginForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        
        // Show loading state
        submitBtn.innerHTML = '<div class="loading"></div> Signing In...';
        submitBtn.disabled = true;

        try {
            const formData = new FormData(loginForm);
            const loginData = {
                username: formData.get('username'),
                password: formData.get('password')
            };

            const response = await fetch('/api/auth/signin', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(loginData)
            });

            const result = await response.json();

            if (result.success) {
                showMessage('Login successful! Redirecting...', 'success');
                
                // Store user data in sessionStorage
                sessionStorage.setItem('user', JSON.stringify(result.user));
                sessionStorage.setItem('token', result.token);
                
                // Redirect based on user role
                setTimeout(() => {
                    if (result.user.role === 'admin') {
                        window.location.href = '/admin.html';
                    } else if (result.user.role === 'doctor') {
                        window.location.href = '/doctor-dashboard.html';
                    } else if (result.user.role === 'patient') {
                        window.location.href = '/patient-dashboard.html';
                    }
                }, 1500);
            } else {
                showMessage(result.message || 'Login failed. Please try again.', 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            showMessage('Network error. Please check your connection and try again.', 'error');
        } finally {
            // Reset button state
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });

    // Check if user is already logged in
    const token = sessionStorage.getItem('token');
    const user = sessionStorage.getItem('user');
    
    if (token && user) {
        const userData = JSON.parse(user);
        if (userData.role === 'admin') {
            window.location.href = '/admin.html';
        } else if (userData.role === 'doctor') {
            window.location.href = '/doctor-dashboard.html';
        } else if (userData.role === 'patient') {
            window.location.href = '/patient-dashboard.html';
        }
    }
});

// Logout function
function logout() {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    window.location.href = '/login.html';
}
