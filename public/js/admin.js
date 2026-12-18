// Admin Dashboard JavaScript
let currentTab = 'pending';
let selectedUsers = new Set();
let allUsers = [];

document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const token = sessionStorage.getItem('token');
    const user = sessionStorage.getItem('user');
    
    if (!token || !user) {
        window.location.href = '/login.html';
        return;
    }

    const userData = JSON.parse(user);
    if (userData.role !== 'admin') {
        window.location.href = '/login.html';
        return;
    }

    // Set admin name
    document.getElementById('adminName').textContent = `${userData.firstName} ${userData.lastName}`;

    // Initialize dashboard
    loadDashboardStats();
    loadUsers();
    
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

async function loadDashboardStats() {
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/admin/dashboard-stats', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();
        
        if (result.success) {
            document.getElementById('pendingCount').textContent = result.stats.pendingUsers;
            document.getElementById('doctorsCount').textContent = result.stats.approvedDoctors;
            document.getElementById('patientsCount').textContent = result.stats.approvedPatients;
            document.getElementById('rejectedCount').textContent = result.stats.rejectedUsers;
        }
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
    }
}

async function loadUsers() {
    try {
        const token = sessionStorage.getItem('token');
        const endpoint = currentTab === 'pending' ? '/api/admin/pending-users' : '/api/admin/all-users';
        
        const response = await fetch(endpoint, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();
        
        if (result.success) {
            allUsers = result.users;
            displayUsers(result.users);
        } else {
            showMessage('Error loading users: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error loading users:', error);
        showMessage('Network error loading users', 'error');
    }
}

function displayUsers(users) {
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';

    if (users.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" style="text-align: center; padding: 40px; color: #666;">
                    <i class="fas fa-inbox" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                    No users found
                </td>
            </tr>
        `;
        return;
    }

    users.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <input type="checkbox" class="user-checkbox" value="${user.id}" 
                       onchange="toggleUserSelection(${user.id})" 
                       ${selectedUsers.has(user.id) ? 'checked' : ''}>
            </td>
            <td>${user.firstName} ${user.lastName}</td>
            <td>${user.username}</td>
            <td>${user.email}</td>
            <td><span class="role-badge role-${user.role}">${user.role}</span></td>
            <td><span class="status-badge status-${user.status}">${user.status}</span></td>
            <td>${user.phone || '-'}</td>
            <td>${user.specialization || '-'}</td>
            <td>${new Date(user.createdAt).toLocaleDateString()}</td>
            <td>
                <div class="action-buttons">
                    ${user.status === 'pending' ? `
                        <button onclick="approveUser(${user.id})" class="btn btn-success" style="padding: 5px 10px; font-size: 0.8rem;">
                            <i class="fas fa-check"></i>
                        </button>
                        <button onclick="rejectUser(${user.id})" class="btn btn-warning" style="padding: 5px 10px; font-size: 0.8rem;">
                            <i class="fas fa-times"></i>
                        </button>
                    ` : ''}
                    <button onclick="deleteUser(${user.id})" class="btn btn-danger" style="padding: 5px 10px; font-size: 0.8rem;">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });

    updateBulkActionButtons();
}

function showTab(tabName) {
    currentTab = tabName;
    
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    // Clear selections
    selectedUsers.clear();
    document.getElementById('selectAll').checked = false;
    
    // Load users for the selected tab
    loadUsers();
}

function toggleSelectAll() {
    const selectAllCheckbox = document.getElementById('selectAll');
    const userCheckboxes = document.querySelectorAll('.user-checkbox');
    
    if (selectAllCheckbox.checked) {
        userCheckboxes.forEach(checkbox => {
            checkbox.checked = true;
            selectedUsers.add(parseInt(checkbox.value));
        });
    } else {
        userCheckboxes.forEach(checkbox => {
            checkbox.checked = false;
        });
        selectedUsers.clear();
    }
    
    updateBulkActionButtons();
}

function toggleUserSelection(userId) {
    if (selectedUsers.has(userId)) {
        selectedUsers.delete(userId);
    } else {
        selectedUsers.add(userId);
    }
    
    // Update select all checkbox
    const userCheckboxes = document.querySelectorAll('.user-checkbox');
    const checkedCount = document.querySelectorAll('.user-checkbox:checked').length;
    const selectAllCheckbox = document.getElementById('selectAll');
    
    if (checkedCount === 0) {
        selectAllCheckbox.indeterminate = false;
        selectAllCheckbox.checked = false;
    } else if (checkedCount === userCheckboxes.length) {
        selectAllCheckbox.indeterminate = false;
        selectAllCheckbox.checked = true;
    } else {
        selectAllCheckbox.indeterminate = true;
    }
    
    updateBulkActionButtons();
}

function updateBulkActionButtons() {
    const bulkApproveBtn = document.getElementById('bulkApproveBtn');
    const bulkRejectBtn = document.getElementById('bulkRejectBtn');
    
    if (selectedUsers.size > 0) {
        bulkApproveBtn.style.display = 'inline-flex';
        bulkRejectBtn.style.display = 'inline-flex';
    } else {
        bulkApproveBtn.style.display = 'none';
        bulkRejectBtn.style.display = 'none';
    }
}

async function approveUser(userId) {
    if (!confirm('Are you sure you want to approve this user?')) return;
    
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch(`/api/admin/approve-user/${userId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();
        
        if (result.success) {
            showMessage(result.message, 'success');
            loadUsers();
            loadDashboardStats();
        } else {
            showMessage('Error: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error approving user:', error);
        showMessage('Network error approving user', 'error');
    }
}

async function rejectUser(userId) {
    if (!confirm('Are you sure you want to reject this user?')) return;
    
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch(`/api/admin/reject-user/${userId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();
        
        if (result.success) {
            showMessage(result.message, 'success');
            loadUsers();
            loadDashboardStats();
        } else {
            showMessage('Error: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error rejecting user:', error);
        showMessage('Network error rejecting user', 'error');
    }
}

async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;
    
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch(`/api/admin/delete-user/${userId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();
        
        if (result.success) {
            showMessage(result.message, 'success');
            loadUsers();
            loadDashboardStats();
        } else {
            showMessage('Error: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        showMessage('Network error deleting user', 'error');
    }
}

async function bulkApprove() {
    if (selectedUsers.size === 0) return;
    
    if (!confirm(`Are you sure you want to approve ${selectedUsers.size} users?`)) return;
    
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/admin/bulk-approve', {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userIds: Array.from(selectedUsers)
            })
        });

        const result = await response.json();
        
        if (result.success) {
            showMessage(result.message, 'success');
            selectedUsers.clear();
            document.getElementById('selectAll').checked = false;
            loadUsers();
            loadDashboardStats();
        } else {
            showMessage('Error: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error bulk approving users:', error);
        showMessage('Network error bulk approving users', 'error');
    }
}

async function bulkReject() {
    if (selectedUsers.size === 0) return;
    
    if (!confirm(`Are you sure you want to reject ${selectedUsers.size} users?`)) return;
    
    try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/admin/bulk-reject', {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userIds: Array.from(selectedUsers)
            })
        });

        const result = await response.json();
        
        if (result.success) {
            showMessage(result.message, 'success');
            selectedUsers.clear();
            document.getElementById('selectAll').checked = false;
            loadUsers();
            loadDashboardStats();
        } else {
            showMessage('Error: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error bulk rejecting users:', error);
        showMessage('Network error bulk rejecting users', 'error');
    }
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        window.location.href = '/login.html';
    }
}
