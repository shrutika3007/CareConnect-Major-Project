// Patient Dashboard JavaScript
let currentPatientTab = 'overview';

document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const token = sessionStorage.getItem('token');
    const user = sessionStorage.getItem('user');
    
    if (!token || !user) {
        window.location.href = '/login.html';
        return;
    }

    const userData = JSON.parse(user);
    if (userData.role !== 'patient') {
        window.location.href = '/login.html';
        return;
    }

    // Set patient name
    document.getElementById('patientName').textContent = `${userData.firstName} ${userData.lastName}`;
    document.getElementById('patientNameMobile').textContent = `${userData.firstName} ${userData.lastName}`;

    // Load patient profile
    loadPatientProfile();
    
    // Set up modal
    setupModal();
    
    // Set up appointment booking form
    setupAppointmentForm();
    
    // Set up file upload functionality
    setupFileUpload();
});

function setupModal() {
    const messageModal = document.getElementById('messageModal');
    const closeModal = document.querySelector('.close');

    closeModal.addEventListener('click', function() {
        messageModal.style.display = 'none';
    });

    window.addEventListener('click', function(event) {
        if (event.target === messageModal) {
            messageModal.style.display = 'none';
        }
    });
}

function showMessage(message, type = 'info') {
    const messageModal = document.getElementById('messageModal');
    const messageContent = document.getElementById('messageContent');
    
    messageContent.innerHTML = `
        <div class="message ${type}">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            ${message}
        </div>
    `;
    messageModal.style.display = 'block';
}

async function loadPatientProfile() {
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/auth/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();
        
        if (result.success) {
            const user = result.user;
            
            // Update dashboard with user information
            document.getElementById('patientIdProfile').textContent = user.id;
            document.getElementById('emailProfile').textContent = user.email;
            document.getElementById('phoneProfile').textContent = user.phone || 'Not provided';
            document.getElementById('memberSinceProfile').textContent = new Date(user.createdAt).toLocaleDateString();
        } else {
            showMessage('Error loading profile: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error loading patient profile:', error);
        showMessage('Network error loading profile', 'error');
    }
}

// Tab management
function showPatientTab(tabName) {
    currentPatientTab = tabName;
    
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab content
    document.getElementById(`${tabName}-tab`).classList.add('active');
    
    // Add active class to clicked tab button
    event.target.classList.add('active');
    
    // Load data for the selected tab
    switch(tabName) {
        case 'appointments':
            loadPatientAppointments();
            break;
        case 'book':
            loadAvailableDoctors();
            break;
        case 'upload':
            setupFileUpload();
            loadPatientFiles();
            break;
        case 'records':
            loadPatientRecords();
            break;
    }
}

// Set up appointment booking form
function setupAppointmentForm() {
    const form = document.getElementById('appointmentForm');
    if (form) {
        form.addEventListener('submit', handleAppointmentBooking);
    }
}

// Set up file upload functionality
function setupFileUpload() {
    const fileUploadArea = document.getElementById('fileUploadArea');
    const fileInput = document.getElementById('appointmentFiles');
    const fileUploadLink = document.querySelector('.file-upload-link');
    
    if (!fileUploadArea || !fileInput) return;
    
    // Click to browse files
    fileUploadLink.addEventListener('click', (e) => {
        e.preventDefault();
        fileInput.click();
    });
    
    fileUploadArea.addEventListener('click', () => {
        fileInput.click();
    });
    
    // Handle file selection
    fileInput.addEventListener('change', handleFileSelection);
    
    // Drag and drop functionality
    fileUploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        fileUploadArea.classList.add('dragover');
    });
    
    fileUploadArea.addEventListener('dragleave', () => {
        fileUploadArea.classList.remove('dragover');
    });
    
    fileUploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        fileUploadArea.classList.remove('dragover');
        
        const files = Array.from(e.dataTransfer.files);
        handleFiles(files);
    });
}

// Handle file selection
function handleFileSelection(e) {
    const files = Array.from(e.target.files);
    handleFiles(files);
}

// Handle files (both selected and dropped)
function handleFiles(files) {
    const validFiles = files.filter(file => {
        const validTypes = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'];
        const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
        const isValidType = validTypes.includes(fileExtension);
        const isValidSize = file.size <= 10 * 1024 * 1024; // 10MB
        
        if (!isValidType) {
            showMessage(`File ${file.name} has an invalid format. Please upload PDF, JPG, PNG, DOC, or DOCX files.`, 'error');
            return false;
        }
        
        if (!isValidSize) {
            showMessage(`File ${file.name} is too large. Please upload files smaller than 10MB.`, 'error');
            return false;
        }
        
        return true;
    });
    
    // Store files for later upload
    window.selectedFiles = window.selectedFiles || [];
    window.selectedFiles = [...window.selectedFiles, ...validFiles];
    
    displaySelectedFiles();
}

// Display selected files
function displaySelectedFiles() {
    const selectedFilesList = document.getElementById('selectedFilesList');
    const filesList = document.getElementById('filesList');
    
    if (!selectedFilesList || !filesList) return;
    
    if (window.selectedFiles && window.selectedFiles.length > 0) {
        selectedFilesList.style.display = 'block';
        
        filesList.innerHTML = window.selectedFiles.map((file, index) => {
            const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
            let iconClass = 'doc';
            let icon = 'fas fa-file-alt';
            
            if (fileExtension === '.pdf') {
                iconClass = 'pdf';
                icon = 'fas fa-file-pdf';
            } else if (['.jpg', '.jpeg', '.png'].includes(fileExtension)) {
                iconClass = 'image';
                icon = 'fas fa-file-image';
            }
            
            const fileSize = (file.size / 1024 / 1024).toFixed(2) + ' MB';
            
            return `
                <div class="file-item">
                    <div class="file-info">
                        <div class="file-icon ${iconClass}">
                            <i class="${icon}"></i>
                        </div>
                        <div class="file-details">
                            <div class="file-name">${file.name}</div>
                            <div class="file-size">${fileSize}</div>
                        </div>
                    </div>
                    <button class="remove-file" onclick="removeFile(${index})" title="Remove file">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        }).join('');
    } else {
        selectedFilesList.style.display = 'none';
    }
}

// Remove file from selection
function removeFile(index) {
    if (window.selectedFiles && window.selectedFiles.length > index) {
        window.selectedFiles.splice(index, 1);
        displaySelectedFiles();
    }
}

// Load available doctors for appointment booking
async function loadAvailableDoctors() {
    try {
        console.log('🔄 Loading available doctors...');
        const token = sessionStorage.getItem('token');
        console.log('Token exists:', !!token);
        
        const response = await fetch('/api/appointments/available-doctors');

        console.log('Response status:', response.status);
        const result = await response.json();
        console.log('API result:', result);
        
        if (result.success) {
            console.log('Doctors loaded:', result.doctors);
            displayAvailableDoctors(result.doctors);
        } else {
            console.error('Error loading doctors:', result.message);
            showMessage('Error loading doctors: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error loading doctors:', error);
        showMessage('Network error loading doctors', 'error');
    }
}

// Display available doctors
function displayAvailableDoctors(doctors) {
    console.log('🔄 Displaying doctors:', doctors);
    const select = document.getElementById('appointmentDoctor');
    
    if (!select) {
        console.error('❌ appointmentDoctor select element not found!');
        return;
    }
    
    select.innerHTML = '<option value="">Choose a doctor...</option>';
    
    // Store doctors data for later use
    window.doctorsData = doctors;
    
    if (doctors && doctors.length > 0) {
        doctors.forEach(doctor => {
            const option = document.createElement('option');
            option.value = doctor.id;
            option.textContent = `${doctor.name} - ${doctor.specialization}`;
            select.appendChild(option);
            console.log('✅ Added doctor option:', option.textContent);
        });
    } else {
        console.log('⚠️ No doctors to display');
    }
}

// Show doctor details when selected
function showDoctorDetails() {
    const select = document.getElementById('appointmentDoctor');
    const doctorId = select.value;
    const doctorDetailsCard = document.getElementById('doctorDetailsCard');
    
    if (doctorId && window.doctorsData) {
        const doctor = window.doctorsData.find(d => d.id == doctorId);
        if (doctor) {
            document.getElementById('selectedDoctorName').textContent = doctor.name;
            document.getElementById('selectedDoctorSpecialization').textContent = doctor.specialization || 'General Practice';
            document.getElementById('selectedDoctorAddress').textContent = doctor.address || 'Address not provided';
            document.getElementById('selectedDoctorPhone').textContent = doctor.phone || 'Phone not provided';
            document.getElementById('selectedDoctorEmail').textContent = doctor.email || 'Email not provided';
            
            doctorDetailsCard.style.display = 'block';
        }
    } else {
        doctorDetailsCard.style.display = 'none';
    }
}

// Handle appointment booking
async function handleAppointmentBooking(e) {
    e.preventDefault();
    
    console.log('📅 Starting appointment booking...');
    
    // Get form values
    const doctorId = document.getElementById('appointmentDoctor')?.value;
    const appointmentDate = document.getElementById('appointmentDate')?.value;
    const appointmentTime = document.getElementById('appointmentTime')?.value;
    const appointmentType = document.getElementById('appointmentType')?.value || 'consultation';
    const reason = document.getElementById('appointmentReason')?.value || '';
    
    console.log('Form values:', { doctorId, appointmentDate, appointmentTime, appointmentType, reason });
    
    // Validation
    if (!doctorId) {
        showMessage('Please select a doctor', 'error');
        return;
    }
    
    if (!appointmentDate) {
        showMessage('Please select an appointment date', 'error');
        return;
    }
    
    if (!appointmentTime) {
        showMessage('Please select an appointment time', 'error');
        return;
    }
    
    const appointmentData = {
        doctorId: doctorId,
        appointmentDate: appointmentDate,
        appointmentTime: appointmentTime,
        appointmentType: appointmentType,
        reason: reason
    };

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    // Show loading state
    submitBtn.innerHTML = '<div class="loading"></div> Booking...';
    submitBtn.disabled = true;

    try {
        const token = sessionStorage.getItem('token');
        
        if (!token) {
            showMessage('Session expired. Please login again.', 'error');
            window.location.href = '/login.html';
            return;
        }
        
        // Create FormData for file upload
        const uploadFormData = new FormData();
        
        // Add appointment data as JSON string (backend can handle both)
        uploadFormData.append('appointmentData', JSON.stringify(appointmentData));
        
        // Also add individual fields for compatibility
        uploadFormData.append('doctorId', doctorId);
        uploadFormData.append('appointmentDate', appointmentDate);
        uploadFormData.append('appointmentTime', appointmentTime);
        uploadFormData.append('appointmentType', appointmentType);
        if (reason) {
            uploadFormData.append('reason', reason);
        }
        
        // Add files if any
        if (window.selectedFiles && window.selectedFiles.length > 0) {
            console.log(`📎 Adding ${window.selectedFiles.length} file(s)...`);
            window.selectedFiles.forEach((file, index) => {
                uploadFormData.append('files', file);
            });
        }
        
        console.log('📤 Sending appointment booking request...');
        
        const response = await fetch('/api/appointments/book', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: uploadFormData
        });

        console.log('📥 Response status:', response.status);
        
        const result = await response.json();
        console.log('📥 Response data:', result);
        
        if (result.success) {
            showMessage('Appointment booked successfully!', 'success');
            e.target.reset();
            
            // Clear selected files
            window.selectedFiles = [];
            displaySelectedFiles();
            
            // Hide doctor details
            const doctorDetailsCard = document.getElementById('doctorDetailsCard');
            if (doctorDetailsCard) {
                doctorDetailsCard.style.display = 'none';
            }
            
            // Switch to appointments tab to show the new appointment
            setTimeout(() => {
                showPatientTab('appointments');
            }, 1000);
        } else {
            console.error('❌ Appointment booking failed:', result.message);
            showMessage('Error: ' + (result.message || 'Failed to book appointment'), 'error');
        }
    } catch (error) {
        console.error('❌ Error booking appointment:', error);
        showMessage('Network error: ' + (error.message || 'Failed to connect to server'), 'error');
    } finally {
        // Reset button state
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// Load patient appointments
async function loadPatientAppointments() {
    try {
        console.log('🔄 Loading patient appointments...');
        const token = sessionStorage.getItem('token');
        
        if (!token) {
            console.error('❌ No token found');
            showMessage('Session expired. Please login again.', 'error');
            window.location.href = '/login.html';
            return;
        }
        
        console.log('📤 Fetching appointments from API...');
        const response = await fetch('/api/appointments/patient', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('📥 Response status:', response.status);
        
        if (!response.ok) {
            console.error('❌ HTTP Error:', response.status, response.statusText);
            showMessage(`Error loading appointments: HTTP ${response.status}`, 'error');
            return;
        }

        const result = await response.json();
        console.log('📥 Response data:', result);
        
        if (result.success) {
            console.log(`✅ Found ${result.appointments ? result.appointments.length : 0} appointments`);
            displayPatientAppointments(result.appointments || []);
        } else {
            console.error('❌ API returned error:', result.message);
            showMessage('Error loading appointments: ' + (result.message || 'Unknown error'), 'error');
            displayPatientAppointments([]); // Show empty state
        }
    } catch (error) {
        console.error('❌ Error loading appointments:', error);
        console.error('Error details:', error.stack);
        showMessage('Network error: ' + (error.message || 'Failed to load appointments'), 'error');
        displayPatientAppointments([]); // Show empty state on error
    }
}

// Display patient appointments
function displayPatientAppointments(appointments) {
    console.log('📋 Displaying appointments:', appointments);
    const tbody = document.getElementById('patientAppointmentsTableBody');
    
    if (!tbody) {
        console.error('❌ patientAppointmentsTableBody element not found!');
        return;
    }
    
    tbody.innerHTML = '';

    if (!appointments || appointments.length === 0) {
        console.log('📋 No appointments to display, showing empty state');
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 40px; color: #666;">
                    <i class="fas fa-calendar-times" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                    No appointments found
                </td>
            </tr>
        `;
        return;
    }
    
    console.log(`📋 Displaying ${appointments.length} appointments`);

    appointments.forEach(appointment => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${appointment.doctorName}</td>
            <td>${appointment.doctorSpecialization || '-'}</td>
            <td>${new Date(appointment.appointmentDate).toLocaleDateString()}</td>
            <td>${appointment.appointmentTime}</td>
            <td><span class="status-badge status-${appointment.status}">${appointment.status}</span></td>
            <td>${appointment.reason || '-'}</td>
            <td>
                <div class="action-buttons">
                    ${appointment.status === 'scheduled' || appointment.status === 'confirmed' ? `
                        <button onclick="cancelPatientAppointment(${appointment.id})" class="btn btn-warning" style="padding: 5px 10px; font-size: 0.8rem;">
                            <i class="fas fa-times"></i>
                        </button>
                    ` : ''}
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Load patient records
async function loadPatientRecords() {
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/patient-records/patient', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();
        
        if (result.success) {
            displayPatientRecords(result.records);
        } else {
            showMessage('Error loading records: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error loading records:', error);
        showMessage('Network error loading records', 'error');
    }
}

// Display patient records
function displayPatientRecords(records) {
    const tbody = document.getElementById('patientRecordsTableBody');
    tbody.innerHTML = '';

    if (records.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px; color: #666;">
                    <i class="fas fa-file-medical" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                    No medical records found
                </td>
            </tr>
        `;
        return;
    }

    records.forEach(record => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${record.doctorName}</td>
            <td>${record.doctorSpecialization || '-'}</td>
            <td>${new Date(record.createdAt).toLocaleDateString()}</td>
            <td>${record.diagnosis || '-'}</td>
            <td>${record.followUpDate ? new Date(record.followUpDate).toLocaleDateString() : '-'}</td>
            <td>
                <button onclick="viewPatientRecordDetails(${record.id})" class="btn btn-primary" style="padding: 5px 10px; font-size: 0.8rem;">
                    <i class="fas fa-eye"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Cancel patient appointment
async function cancelPatientAppointment(appointmentId) {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;
    
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch(`/api/appointments/${appointmentId}/cancel`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();
        
        if (result.success) {
            showMessage(result.message, 'success');
            loadPatientAppointments();
        } else {
            showMessage('Error: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error cancelling appointment:', error);
        showMessage('Network error cancelling appointment', 'error');
    }
}

// Filter patient appointments
function filterPatientAppointments() {
    const status = document.getElementById('patientAppointmentStatusFilter').value;
    // Reload appointments with filters
    loadPatientAppointments();
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        window.location.href = '/login.html';
    }
}

// File Upload Functions
function setupFileUpload() {
    const form = document.getElementById('fileUploadForm');
    if (!form) return;
    
    form.addEventListener('submit', handleFileUpload);
    loadAvailableDoctorsForUpload();
}

async function loadAvailableDoctorsForUpload() {
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/appointments/available-doctors', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const result = await response.json();
        const doctorSelect = document.getElementById('doctorSelect');
        
        if (result.success && doctorSelect) {
            doctorSelect.innerHTML = '<option value="">Select doctor (optional)</option>';
            result.doctors.forEach(doctor => {
                const option = document.createElement('option');
                option.value = doctor.id;
                option.textContent = `${doctor.firstName} ${doctor.lastName} - ${doctor.specialization}`;
                doctorSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading doctors for upload:', error);
    }
}

async function handleFileUpload(event) {
    event.preventDefault();
    
    const formData = new FormData();
    const fileInput = document.getElementById('fileInput');
    const category = document.getElementById('fileCategory').value;
    const description = document.getElementById('fileDescription').value;
    const doctorId = document.getElementById('doctorSelect').value;
    
    if (!fileInput.files[0]) {
        showMessage('Please select a file to upload', 'error');
        return;
    }
    
    if (!category) {
        showMessage('Please select a category', 'error');
        return;
    }
    
    formData.append('file', fileInput.files[0]);
    formData.append('category', category);
    formData.append('description', description);
    formData.append('doctorId', doctorId);
    
    // Show progress
    const progressDiv = document.getElementById('uploadProgress');
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');
    
    progressDiv.style.display = 'block';
    progressFill.style.width = '0%';
    progressText.textContent = 'Uploading...';
    
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/patient-files/upload', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            progressFill.style.width = '100%';
            progressText.textContent = 'Upload complete!';
            showMessage('File uploaded successfully!', 'success');
            
            // Reset form
            document.getElementById('fileUploadForm').reset();
            
            // Reload files list
            loadPatientFiles();
            
            // Hide progress after 2 seconds
            setTimeout(() => {
                progressDiv.style.display = 'none';
            }, 2000);
        } else {
            showMessage('Upload failed: ' + result.message, 'error');
            progressDiv.style.display = 'none';
        }
    } catch (error) {
        console.error('Upload error:', error);
        showMessage('Upload failed: ' + error.message, 'error');
        progressDiv.style.display = 'none';
    }
}

async function loadPatientFiles() {
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/patient-files/patient', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const result = await response.json();
        const filesList = document.getElementById('patientFilesList');
        
        if (result.success && filesList) {
            displayPatientFiles(result.files);
        }
    } catch (error) {
        console.error('Error loading patient files:', error);
    }
}

function displayPatientFiles(files) {
    const filesList = document.getElementById('patientFilesList');
    if (!filesList) return;
    
    if (files.length === 0) {
        filesList.innerHTML = '<p class="no-data">No files uploaded yet.</p>';
        return;
    }
    
    filesList.innerHTML = files.map(file => `
        <div class="file-item">
            <div class="file-info">
                <div class="file-icon">
                    <i class="fas fa-${getFileIcon(file.fileType)}"></i>
                </div>
                <div class="file-details">
                    <h4>${file.originalName}</h4>
                    <p class="file-meta">
                        <span class="category">${getCategoryLabel(file.category)}</span>
                        <span class="size">${formatFileSize(file.fileSize)}</span>
                        <span class="date">${formatDate(file.uploadedAt)}</span>
                    </p>
                    ${file.description ? `<p class="description">${file.description}</p>` : ''}
                    ${file.doctorName ? `<p class="doctor">Assigned to: ${file.doctorName} (${file.doctorSpecialization})</p>` : ''}
                </div>
            </div>
            <div class="file-actions">
                <button onclick="viewFile(${file.id})" class="btn btn-sm btn-primary">
                    <i class="fas fa-eye"></i> View
                </button>
                <button onclick="downloadFile(${file.id})" class="btn btn-sm btn-secondary">
                    <i class="fas fa-download"></i> Download
                </button>
                <button onclick="deleteFile(${file.id})" class="btn btn-sm btn-danger">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        </div>
    `).join('');
}

function getFileIcon(fileType) {
    if (fileType.includes('pdf')) return 'file-pdf';
    if (fileType.includes('image')) return 'file-image';
    if (fileType.includes('word')) return 'file-word';
    return 'file';
}

function getCategoryLabel(category) {
    const labels = {
        'blood_report': 'Blood Report',
        'xray': 'X-Ray',
        'scan': 'Scan',
        'prescription': 'Prescription',
        'other': 'Other'
    };
    return labels[category] || 'Other';
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString();
}

function viewFile(fileId) {
    const token = sessionStorage.getItem('token');
    const url = `/api/patient-files/download/${fileId}?token=${token}`;
    window.open(url, '_blank');
}

function downloadFile(fileId) {
    const token = sessionStorage.getItem('token');
    const url = `/api/patient-files/download/${fileId}?token=${token}`;
    const link = document.createElement('a');
    link.href = url;
    link.download = '';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

async function deleteFile(fileId) {
    if (!confirm('Are you sure you want to delete this file?')) return;
    
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch(`/api/patient-files/${fileId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage('File deleted successfully', 'success');
            loadPatientFiles();
        } else {
            showMessage('Delete failed: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Delete error:', error);
        showMessage('Delete failed: ' + error.message, 'error');
    }
}

function filterPatientFiles() {
    const filter = document.getElementById('fileFilter').value;
    loadPatientFiles(filter);
}
