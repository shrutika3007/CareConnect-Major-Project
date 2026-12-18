// Signup JavaScript
document.addEventListener('DOMContentLoaded', function() {
    const signupForm = document.getElementById('signupForm');
    const roleSelect = document.getElementById('role');
    const doctorFields = document.getElementById('doctorFields');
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
        messageModal.classList.remove('hidden');
        console.log('Modal should be visible now');
    }

    // Show/hide doctor fields based on role selection
    roleSelect.addEventListener('change', function() {
        console.log('Role changed to:', this.value);
        if (this.value === 'doctor') {
            doctorFields.style.display = 'block';
            document.getElementById('specialization').required = true;
            document.getElementById('licenseNumber').required = true;
            document.getElementById('address').required = true;
            console.log('Doctor fields shown');
        } else {
            doctorFields.style.display = 'none';
            document.getElementById('specialization').required = false;
            document.getElementById('licenseNumber').required = false;
            document.getElementById('address').required = false;
            console.log('Doctor fields hidden');
        }
    });

    // Password confirmation validation
    function validatePassword() {
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        if (password !== confirmPassword) {
            document.getElementById('confirmPassword').setCustomValidity('Passwords do not match');
            return false;
        } else {
            document.getElementById('confirmPassword').setCustomValidity('');
            return true;
        }
    }

    // Add password validation on input
    document.getElementById('confirmPassword').addEventListener('input', validatePassword);
    document.getElementById('password').addEventListener('input', validatePassword);

    // Signup form submission
    signupForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        console.log('Form submitted!');
        
        // Validate password match
        if (!validatePassword()) {
            showMessage('Passwords do not match. Please try again.', 'error');
            return;
        }

        const submitBtn = signupForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        
        // Show loading state
        submitBtn.innerHTML = '<div class="loading"></div> Creating Account...';
        submitBtn.disabled = true;

        try {
            const formData = new FormData(signupForm);
            const signupData = {
                username: formData.get('username'),
                email: formData.get('email'),
                password: formData.get('password'),
                role: formData.get('role'),
                firstName: formData.get('firstName'),
                lastName: formData.get('lastName'),
                phone: formData.get('phone'),
                specialization: formData.get('specialization') || null,
                licenseNumber: formData.get('licenseNumber') || null,
                address: formData.get('address') || null
            };

            console.log('Sending signup data:', signupData);

            const response = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(signupData)
            });

            console.log('Response status:', response.status);
            console.log('Response headers:', response.headers);

            const result = await response.json();
            console.log('Response result:', result);

            if (result.success) {
                const role = signupData.role;
                const isDoctor = role === 'doctor';
                
                showMessage(`
                    <div class="text-center">
                        <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <i class="fas fa-check-circle text-3xl text-green-600"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-800 mb-3">Registration Successful!</h3>
                        <p class="text-gray-600 mb-4">Your ${isDoctor ? 'doctor' : 'patient'} account has been created successfully.</p>
                        <div class="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg mb-4">
                            <p class="text-blue-800 font-medium">
                                <i class="fas fa-info-circle mr-2"></i>
                                Your account is pending admin approval
                            </p>
                            <p class="text-blue-700 text-sm mt-2">
                                You will be able to sign in once an administrator approves your account. 
                                This usually takes 24-48 hours.
                            </p>
                        </div>
                        <p class="text-gray-500 text-sm">Redirecting to login page...</p>
                    </div>
                `, 'success');
                
                // Clear the form
                signupForm.reset();
                
                // Redirect to login page after 5 seconds
                setTimeout(() => {
                    window.location.href = '/login.html';
                }, 5000);
            } else {
                showMessage(result.message || 'Registration failed. Please try again.', 'error');
            }
        } catch (error) {
            console.error('Signup error:', error);
            console.error('Error details:', error.message);
            
            // Show detailed error message
            let errorMessage = 'Registration failed. ';
            if (error.message.includes('fetch')) {
                errorMessage += 'Unable to connect to server. Please check your internet connection.';
            } else if (error.message.includes('JSON')) {
                errorMessage += 'Server response error. Please try again.';
            } else {
                errorMessage += 'Please try again or contact support.';
            }
            
            showMessage(errorMessage, 'error');
        } finally {
            // Reset button state
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });

    // Real-time username validation
    const usernameInput = document.getElementById('username');
    let usernameTimeout;

    usernameInput.addEventListener('input', function() {
        clearTimeout(usernameTimeout);
        const username = this.value.trim();
        
        if (username.length >= 3) {
            usernameTimeout = setTimeout(async () => {
                try {
                    // You can add a username availability check API call here
                    // For now, we'll just do basic validation
                    if (username === 'admin') {
                        this.setCustomValidity('Username is not available');
                    } else {
                        this.setCustomValidity('');
                    }
                } catch (error) {
                    console.error('Username validation error:', error);
                }
            }, 500);
        }
    });

    // Email validation
    const emailInput = document.getElementById('email');
    emailInput.addEventListener('input', function() {
        const email = this.value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        if (email && !emailRegex.test(email)) {
            this.setCustomValidity('Please enter a valid email address');
        } else {
            this.setCustomValidity('');
        }
    });

    // Phone number formatting
    const phoneInput = document.getElementById('phone');
    phoneInput.addEventListener('input', function() {
        let value = this.value.replace(/\D/g, '');
        if (value.length > 0) {
            if (value.length <= 3) {
                value = value;
            } else if (value.length <= 6) {
                value = value.slice(0, 3) + '-' + value.slice(3);
            } else if (value.length <= 10) {
                value = value.slice(0, 3) + '-' + value.slice(3, 6) + '-' + value.slice(6);
            } else {
                value = value.slice(0, 3) + '-' + value.slice(3, 6) + '-' + value.slice(6, 10);
            }
        }
        this.value = value;
    });
});
