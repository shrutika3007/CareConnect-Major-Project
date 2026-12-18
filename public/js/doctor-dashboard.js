// Doctor Dashboard JavaScript
let currentDoctorTab = 'overview';

document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const token = sessionStorage.getItem('token');
    const user = sessionStorage.getItem('user');
    
    if (!token || !user) {
        window.location.href = '/login.html';
        return;
    }

    const userData = JSON.parse(user);
    if (userData.role !== 'doctor') {
        window.location.href = '/login.html';
        return;
    }

    // Set doctor name
    document.getElementById('doctorName').textContent = `${userData.firstName} ${userData.lastName}`;

    // Load overview statistics
    loadOverviewStats();
    
    // Set up modal
    setupModal();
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

// Load overview statistics
async function loadOverviewStats() {
    try {
        const token = sessionStorage.getItem('token');
        
        // Load today's appointments
        const todayResponse = await fetch('/api/appointments/doctor/today', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const todayAppointments = todayResponse.ok ? await todayResponse.json() : [];
        
        // Load total patients
        const patientsResponse = await fetch('/api/patients', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const patients = patientsResponse.ok ? await patientsResponse.json() : [];
        
        // Load pending records
        const recordsResponse = await fetch('/api/records/pending', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const pendingRecords = recordsResponse.ok ? await recordsResponse.json() : [];
        
        // Load upcoming appointments
        const upcomingResponse = await fetch('/api/appointments/doctor/upcoming', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const upcomingAppointments = upcomingResponse.ok ? await upcomingResponse.json() : [];
        
        // Update overview stats
        document.getElementById('todayAppointments').textContent = todayAppointments.length || 0;
        document.getElementById('totalPatients').textContent = patients.length || 0;
        document.getElementById('pendingRecords').textContent = pendingRecords.length || 0;
        document.getElementById('upcomingAppointments').textContent = upcomingAppointments.length || 0;
        
    } catch (error) {
        console.error('Error loading overview stats:', error);
        showMessage('Failed to load overview statistics', 'error');
    }
}

async function loadDoctorProfile() {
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
            
            // Update profile information in the profile tab
            document.getElementById('doctorIdProfile').textContent = user.id;
            document.getElementById('specializationProfile').textContent = user.specialization || 'Not specified';
            document.getElementById('licenseNumberProfile').textContent = user.licenseNumber || 'Not provided';
            document.getElementById('memberSinceProfile').textContent = new Date(user.createdAt).toLocaleDateString();
        } else {
            showMessage('Error loading profile: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error loading doctor profile:', error);
        showMessage('Network error loading profile', 'error');
    }
}

// Tab management
function showDoctorTab(tabName) {
    currentDoctorTab = tabName;
    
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
        case 'overview':
            loadOverviewStats();
            break;
        case 'profile':
            loadDoctorProfile();
            break;
        case 'appointments':
            loadDoctorAppointments();
            break;
        case 'patients':
            loadDoctorPatients();
            break;
        case 'files':
            loadDoctorPatientsForFiles();
            break;
        case 'records':
            loadDoctorRecords();
            break;
    }
}

// Load doctor appointments
async function loadDoctorAppointments() {
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/appointments/doctor', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();
        
        if (result.success) {
            displayDoctorAppointments(result.appointments);
        } else {
            showMessage('Error loading appointments: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error loading appointments:', error);
        showMessage('Network error loading appointments', 'error');
    }
}

// Display doctor appointments
function displayDoctorAppointments(appointments) {
    const tbody = document.getElementById('appointmentsTableBody');
    tbody.innerHTML = '';

    if (appointments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px; color: #666;">
                    <i class="fas fa-calendar-times" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                    No appointments found
                </td>
            </tr>
        `;
        return;
    }

    appointments.forEach(appointment => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${appointment.patientName}</td>
            <td>${new Date(appointment.appointmentDate).toLocaleDateString()}</td>
            <td>${appointment.appointmentTime}</td>
            <td><span class="status-badge status-${appointment.status}">${appointment.status}</span></td>
            <td>${appointment.reason || '-'}</td>
            <td>
                <div class="action-buttons">
                    ${appointment.status === 'scheduled' ? `
                        <button onclick="updateAppointmentStatus(${appointment.id}, 'confirmed')" class="btn btn-success" style="padding: 5px 10px; font-size: 0.8rem;">
                            <i class="fas fa-check"></i>
                        </button>
                    ` : ''}
                    ${appointment.status === 'confirmed' ? `
                        <button onclick="updateAppointmentStatus(${appointment.id}, 'completed')" class="btn btn-primary" style="padding: 5px 10px; font-size: 0.8rem;">
                            <i class="fas fa-check-circle"></i>
                        </button>
                    ` : ''}
                    <button onclick="cancelAppointment(${appointment.id})" class="btn btn-warning" style="padding: 5px 10px; font-size: 0.8rem;">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Load doctor patients
async function loadDoctorPatients() {
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/patient-records/doctor/patients', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();
        
        if (result.success) {
            displayDoctorPatients(result.patients);
        } else {
            showMessage('Error loading patients: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error loading patients:', error);
        showMessage('Network error loading patients', 'error');
    }
}

// Display doctor patients
function displayDoctorPatients(patients) {
    const tbody = document.getElementById('patientsTableBody');
    tbody.innerHTML = '';

    if (patients.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px; color: #666;">
                    <i class="fas fa-user-times" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                    No patients found
                </td>
            </tr>
        `;
        return;
    }

    patients.forEach(patient => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${patient.name}</td>
            <td>${patient.email}</td>
            <td>${patient.phone || '-'}</td>
            <td>${patient.totalRecords}</td>
            <td>${new Date(patient.lastVisit).toLocaleDateString()}</td>
            <td>
                <button onclick="viewPatientDetails(${patient.id})" class="btn btn-primary" style="padding: 5px 10px; font-size: 0.8rem;">
                    <i class="fas fa-eye"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Load doctor records
async function loadDoctorRecords() {
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/patient-records/doctor', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();
        
        if (result.success) {
            displayDoctorRecords(result.records);
        } else {
            showMessage('Error loading records: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error loading records:', error);
        showMessage('Network error loading records', 'error');
    }
}

// Display doctor records
function displayDoctorRecords(records) {
    const tbody = document.getElementById('recordsTableBody');
    tbody.innerHTML = '';

    if (records.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 40px; color: #666;">
                    <i class="fas fa-file-medical" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                    No records found
                </td>
            </tr>
        `;
        return;
    }

    records.forEach(record => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${record.patientName}</td>
            <td>${new Date(record.createdAt).toLocaleDateString()}</td>
            <td>${record.diagnosis || '-'}</td>
            <td>${record.followUpDate ? new Date(record.followUpDate).toLocaleDateString() : '-'}</td>
            <td>
                <button onclick="viewRecordDetails(${record.id})" class="btn btn-primary" style="padding: 5px 10px; font-size: 0.8rem;">
                    <i class="fas fa-eye"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Update appointment status
async function updateAppointmentStatus(appointmentId, status) {
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch(`/api/appointments/${appointmentId}/status`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                status: status,
                notes: null  // Explicitly set notes to null
            })
        });

        const result = await response.json();
        
        if (result.success) {
            showMessage(result.message, 'success');
            loadDoctorAppointments();
        } else {
            showMessage('Error: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error updating appointment status:', error);
        showMessage('Network error updating appointment', 'error');
    }
}

// Cancel appointment
async function cancelAppointment(appointmentId) {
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
            loadDoctorAppointments();
        } else {
            showMessage('Error: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error cancelling appointment:', error);
        showMessage('Network error cancelling appointment', 'error');
    }
}

// Filter appointments
function filterAppointments() {
    const status = document.getElementById('appointmentStatusFilter').value;
    const date = document.getElementById('appointmentDateFilter').value;
    
    // Reload appointments with filters
    loadDoctorAppointments();
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        window.location.href = '/login.html';
    }
}

// Patient Files Functions
async function loadDoctorPatientsForFiles() {
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/patient-records/doctor/patients', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const result = await response.json();
        const patientSelect = document.getElementById('patientSelect');
        
        if (result.success && patientSelect) {
            patientSelect.innerHTML = '<option value="">Select Patient</option>';
            result.patients.forEach(patient => {
                const option = document.createElement('option');
                option.value = patient.id;
                option.textContent = `${patient.firstName} ${patient.lastName}`;
                patientSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading patients for files:', error);
    }
}

async function loadPatientFiles() {
    const patientId = document.getElementById('patientSelect').value;
    if (!patientId) {
        document.getElementById('patientFilesList').innerHTML = '<p class="no-data">Please select a patient to view their files.</p>';
        return;
    }
    
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch(`/api/patient-files/doctor/patient/${patientId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const result = await response.json();
        const filesList = document.getElementById('patientFilesList');
        
        if (result.success && filesList) {
            displayDoctorPatientFiles(result.files, result.patient);
        }
    } catch (error) {
        console.error('Error loading patient files:', error);
    }
}

function displayDoctorPatientFiles(files, patient) {
    const filesList = document.getElementById('patientFilesList');
    if (!filesList) return;
    
    if (files.length === 0) {
        filesList.innerHTML = `<p class="no-data">No files uploaded by ${patient.name} yet.</p>`;
        return;
    }
    
    filesList.innerHTML = `
        <div class="patient-info">
            <h3>Files uploaded by: ${patient.name}</h3>
        </div>
        ${files.map(file => `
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
                    </div>
                </div>
                <div class="file-actions">
                    <button onclick="viewFile(${file.id})" class="btn btn-sm btn-primary">
                        <i class="fas fa-eye"></i> View
                    </button>
                    <button onclick="downloadFile(${file.id})" class="btn btn-sm btn-secondary">
                        <i class="fas fa-download"></i> Download
                    </button>
                </div>
            </div>
        `).join('')}
    `;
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

function filterPatientFiles() {
    // This would filter files by category if needed
    loadPatientFiles();
}
