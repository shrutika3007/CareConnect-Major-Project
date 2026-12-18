// Responsive enhancements for mobile and desktop experience

document.addEventListener('DOMContentLoaded', function() {
    // Initialize responsive features
    initializeResponsiveFeatures();
    initializeMobileMenu();
    initializeFormEnhancements();
    initializeTableResponsiveness();
    initializeModalEnhancements();
});

// Initialize all responsive features
function initializeResponsiveFeatures() {
    // Add touch-friendly interactions
    addTouchFriendlyInteractions();
    
    // Handle orientation changes
    window.addEventListener('orientationchange', function() {
        setTimeout(handleOrientationChange, 100);
    });
    
    // Handle window resize
    window.addEventListener('resize', debounce(handleWindowResize, 250));
}

// Mobile menu functionality
function initializeMobileMenu() {
    const hamburgerButtons = document.querySelectorAll('.hamburger');
    const mobileMenus = document.querySelectorAll('.mobile-menu');
    
    hamburgerButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.stopPropagation();
            const mobileMenu = this.closest('nav').querySelector('.mobile-menu');
            if (mobileMenu) {
                toggleMobileMenu(mobileMenu, this);
            }
        });
    });
    
    // Close mobile menu when clicking outside
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.nav-mobile')) {
            closeAllMobileMenus();
        }
    });
    
    // Close mobile menu on escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeAllMobileMenus();
        }
    });
}

// Toggle mobile menu
function toggleMobileMenu(mobileMenu, hamburger) {
    const isActive = mobileMenu.classList.contains('active');
    
    if (isActive) {
        closeMobileMenu(mobileMenu, hamburger);
    } else {
        openMobileMenu(mobileMenu, hamburger);
    }
}

// Open mobile menu
function openMobileMenu(mobileMenu, hamburger) {
    mobileMenu.classList.add('active');
    hamburger.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Close mobile menu
function closeMobileMenu(mobileMenu, hamburger) {
    mobileMenu.classList.remove('active');
    hamburger.classList.remove('active');
    document.body.style.overflow = '';
}

// Close all mobile menus
function closeAllMobileMenus() {
    const mobileMenus = document.querySelectorAll('.mobile-menu.active');
    const activeHamburgers = document.querySelectorAll('.hamburger.active');
    
    mobileMenus.forEach(menu => menu.classList.remove('active'));
    activeHamburgers.forEach(hamburger => hamburger.classList.remove('active'));
    document.body.style.overflow = '';
}

// Global mobile menu toggle function (for inline onclick handlers)
function toggleMobileMenu() {
    const mobileMenu = document.getElementById('mobileMenu');
    const hamburger = document.querySelector('.hamburger');
    
    if (mobileMenu && hamburger) {
        toggleMobileMenu(mobileMenu, hamburger);
    }
}

// Form enhancements for mobile
function initializeFormEnhancements() {
    // Add mobile-friendly form interactions
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        enhanceFormForMobile(form);
    });
    
    // Handle select dropdowns on mobile
    const selects = document.querySelectorAll('select');
    selects.forEach(select => {
        select.addEventListener('focus', function() {
            if (isMobile()) {
                // Scroll to select on mobile to ensure it's visible
                setTimeout(() => {
                    this.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 300);
            }
        });
    });
}

// Enhance form for mobile
function enhanceFormForMobile(form) {
    const inputs = form.querySelectorAll('input, textarea, select');
    
    inputs.forEach(input => {
        // Add touch-friendly styling
        input.addEventListener('touchstart', function() {
            this.style.transform = 'scale(1.02)';
        });
        
        input.addEventListener('touchend', function() {
            this.style.transform = 'scale(1)';
        });
        
        // Handle input focus on mobile
        input.addEventListener('focus', function() {
            if (isMobile()) {
                // Add extra padding to prevent zoom on iOS
                this.style.fontSize = '16px';
            }
        });
    });
}

// Table responsiveness
function initializeTableResponsiveness() {
    const tables = document.querySelectorAll('table');
    tables.forEach(table => {
        makeTableResponsive(table);
    });
}

// Make table responsive
function makeTableResponsive(table) {
    if (!table.closest('.table-responsive')) {
        const wrapper = document.createElement('div');
        wrapper.className = 'table-responsive';
        table.parentNode.insertBefore(wrapper, table);
        wrapper.appendChild(table);
    }
    
    // Add horizontal scroll indicator on mobile
    if (isMobile()) {
        addScrollIndicator(table);
    }
}

// Add scroll indicator to tables
function addScrollIndicator(table) {
    const wrapper = table.closest('.table-responsive');
    if (!wrapper) return;
    
    const indicator = document.createElement('div');
    indicator.className = 'scroll-indicator';
    indicator.innerHTML = '<i class="fas fa-arrows-alt-h"></i> Scroll horizontally';
    indicator.style.cssText = `
        position: absolute;
        top: 10px;
        right: 10px;
        background: rgba(0,0,0,0.7);
        color: white;
        padding: 5px 10px;
        border-radius: 15px;
        font-size: 12px;
        z-index: 10;
        pointer-events: none;
        opacity: 0.8;
    `;
    
    wrapper.style.position = 'relative';
    wrapper.appendChild(indicator);
    
    // Hide indicator after 3 seconds
    setTimeout(() => {
        if (indicator.parentNode) {
            indicator.parentNode.removeChild(indicator);
        }
    }, 3000);
}

// Modal enhancements
function initializeModalEnhancements() {
    const modals = document.querySelectorAll('.modal-overlay');
    modals.forEach(modal => {
        enhanceModalForMobile(modal);
    });
}

// Enhance modal for mobile
function enhanceModalForMobile(modal) {
    // Handle modal close on backdrop click
    modal.addEventListener('click', function(e) {
        if (e.target === this) {
            closeModal(this);
        }
    });
    
    // Handle escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal(modal);
        }
    });
    
    // Prevent body scroll when modal is open
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                if (modal.classList.contains('active')) {
                    document.body.style.overflow = 'hidden';
                } else {
                    document.body.style.overflow = '';
                }
            }
        });
    });
    
    observer.observe(modal, { attributes: true });
}

// Close modal
function closeModal(modal) {
    modal.classList.add('hidden');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

// Add touch-friendly interactions
function addTouchFriendlyInteractions() {
    // Add touch feedback to buttons
    const buttons = document.querySelectorAll('button, .btn-primary, .btn-secondary, .btn-success, .btn-warning');
    buttons.forEach(button => {
        button.addEventListener('touchstart', function() {
            this.style.transform = 'scale(0.98)';
        });
        
        button.addEventListener('touchend', function() {
            this.style.transform = 'scale(1)';
        });
        
        button.addEventListener('touchcancel', function() {
            this.style.transform = 'scale(1)';
        });
    });
    
    // Add touch feedback to cards
    const cards = document.querySelectorAll('.responsive-card, .stat-card-responsive');
    cards.forEach(card => {
        card.addEventListener('touchstart', function() {
            this.style.transform = 'scale(0.99)';
        });
        
        card.addEventListener('touchend', function() {
            this.style.transform = 'scale(1)';
        });
        
        card.addEventListener('touchcancel', function() {
            this.style.transform = 'scale(1)';
        });
    });
}

// Handle orientation change
function handleOrientationChange() {
    // Close mobile menus on orientation change
    closeAllMobileMenus();
    
    // Recalculate table responsiveness
    const tables = document.querySelectorAll('table');
    tables.forEach(table => {
        if (table.offsetWidth > table.parentElement.offsetWidth) {
            table.parentElement.style.overflowX = 'auto';
        }
    });
}

// Handle window resize
function handleWindowResize() {
    // Update mobile menu visibility
    updateMobileMenuVisibility();
    
    // Recalculate responsive elements
    recalculateResponsiveElements();
}

// Update mobile menu visibility
function updateMobileMenuVisibility() {
    const isMobileView = window.innerWidth < 1024;
    const mobileMenus = document.querySelectorAll('.mobile-menu');
    const desktopNavs = document.querySelectorAll('.nav-desktop');
    
    if (isMobileView) {
        // Close mobile menus when switching to mobile view
        closeAllMobileMenus();
    }
}

// Recalculate responsive elements
function recalculateResponsiveElements() {
    // Update dashboard grid
    const dashboardGrids = document.querySelectorAll('.dashboard-grid');
    dashboardGrids.forEach(grid => {
        const cards = grid.querySelectorAll('.stat-card-responsive');
        const isMobile = window.innerWidth < 640;
        const isTablet = window.innerWidth < 1024;
        
        cards.forEach((card, index) => {
            if (isMobile) {
                card.style.marginBottom = '1rem';
            } else if (isTablet) {
                card.style.marginBottom = index % 2 === 1 ? '1rem' : '0';
            } else {
                card.style.marginBottom = '0';
            }
        });
    });
}

// Utility functions
function isMobile() {
    return window.innerWidth < 768;
}

function isTablet() {
    return window.innerWidth >= 768 && window.innerWidth < 1024;
}

function isDesktop() {
    return window.innerWidth >= 1024;
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Throttle function
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Smooth scroll to element
function smoothScrollTo(element, offset = 0) {
    const elementPosition = element.offsetTop - offset;
    window.scrollTo({
        top: elementPosition,
        behavior: 'smooth'
    });
}

// Show loading state
function showLoading(element) {
    const loadingHTML = '<div class="loading-spinner"></div>';
    if (element) {
        element.innerHTML = loadingHTML;
    }
}

// Hide loading state
function hideLoading(element, originalContent) {
    if (element && originalContent) {
        element.innerHTML = originalContent;
    }
}

// Show toast notification
function showToast(message, type = 'info', duration = 3000) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'error' ? '#ef4444' : type === 'success' ? '#10b981' : '#3b82f6'};
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        transform: translateX(100%);
        transition: transform 0.3s ease;
    `;
    
    document.body.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
        toast.style.transform = 'translateX(0)';
    }, 100);
    
    // Auto remove
    setTimeout(() => {
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }, duration);
}

// Export functions for global use
window.toggleMobileMenu = toggleMobileMenu;
window.closeAllMobileMenus = closeAllMobileMenus;
window.showToast = showToast;
window.smoothScrollTo = smoothScrollTo;
