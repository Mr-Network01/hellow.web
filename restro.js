// Global JavaScript for Restaurant Connect
// Handles ALL client-side interactions

// Check login status on page load
document.addEventListener("DOMContentLoaded", function() {
    checkLoginStatus();
    loadPageContent();
    setupEventListeners();
});

// Check if user is logged in via AJAX
function checkLoginStatus() {
    fetch('index.php?action=checkAuth')
        .then(response => response.json())
        .then(data => {
            updateNavigation(data.loggedIn);
            if (data.loggedIn) {
                document.getElementById('userFullname').textContent = data.fullname;
            }
        })
        .catch(error => console.error('Error:', error));
}

// Update navigation based on login status
function updateNavigation(isLoggedIn) {
    const navLogin = document.getElementById('navLogin');
    const navRegister = document.getElementById('navRegister');
    const navDashboard = document.getElementById('navDashboard');
    const navSubmit = document.getElementById('navSubmit');
    const navLogout = document.getElementById('navLogout');
    
    if (isLoggedIn) {
        if (navLogin) navLogin.classList.add('hidden');
        if (navRegister) navRegister.classList.add('hidden');
        if (navDashboard) navDashboard.classList.remove('hidden');
        if (navSubmit) navSubmit.classList.remove('hidden');
        if (navLogout) navLogout.classList.remove('hidden');
    } else {
        if (navLogin) navLogin.classList.remove('hidden');
        if (navRegister) navRegister.classList.remove('hidden');
        if (navDashboard) navDashboard.classList.add('hidden');
        if (navSubmit) navSubmit.classList.add('hidden');
        if (navLogout) navLogout.classList.add('hidden');
    }
}

// Load page content based on URL parameter
function loadPageContent() {
    const urlParams = new URLSearchParams(window.location.search);
    const page = urlParams.get('page') || 'home';
    
    if (page === 'home') {
        loadAllStories();
        showDynamicGreeting();
    } else if (page === 'dashboard') {
        loadUserStories();
    } else if (page === 'login') {
        setupLoginForm();
    } else if (page === 'register') {
        setupRegisterForm();
        setupPasswordStrength();
    } else if (page === 'submit') {
        setupIdeaForm();
        setupCharCounter();
    }
}

// Load all success stories from server
function loadAllStories() {
    fetch('index.php?action=getStories')
        .then(response => response.json())
        .then(data => {
            const container = document.getElementById('ideasContainer');
            if (data.stories && data.stories.length > 0) {
                container.innerHTML = data.stories.map(story => `
                    <div class="idea-card" data-cuisine="${escapeHtml(story.cuisine_type)}">
                        <h3>${escapeHtml(story.title)}</h3>
                        <div class="idea-meta">
                            <span><strong>👨‍🍳 Owner:</strong> ${escapeHtml(story.fullname)}</span>
                            <span><strong>🍴 Restaurant:</strong> ${escapeHtml(story.restaurant_name)}</span>
                            <span><strong>🌍 Country:</strong> ${escapeHtml(story.country)}</span>
                            <span><strong>🌮 Cuisine:</strong> <span class="cuisine-badge">${escapeHtml(story.cuisine_type)}</span></span>
                        </div>
                        <div class="idea-story">${escapeHtml(story.story).replace(/\n/g, '<br/>')}</div>
                        <div class="idea-date">📅 Posted on: ${new Date(story.created_at).toLocaleDateString()}</div>
                    </div>
                `).join('');
            } else {
                container.innerHTML = '<div class="error-message">No success stories yet. Be the first to share!</div>';
            }
        })
        .catch(error => console.error('Error:', error));
}

// Load user's own stories for dashboard
function loadUserStories() {
    fetch('index.php?action=getMyStories')
        .then(response => response.json())
        .then(data => {
            const container = document.getElementById('myIdeasContainer');
            const countSpan = document.getElementById('ideaCount');
            
            if (countSpan) countSpan.textContent = data.stories.length;
            
            if (data.stories && data.stories.length > 0) {
                container.innerHTML = data.stories.map(story => `
                    <div class="idea-card">
                        <h3>${escapeHtml(story.title)}</h3>
                        <div class="idea-meta">
                            <span><strong>🍴 Restaurant:</strong> ${escapeHtml(story.restaurant_name)}</span>
                            <span><strong>🌮 Cuisine:</strong> <span class="cuisine-badge">${escapeHtml(story.cuisine_type)}</span></span>
                        </div>
                        <div class="idea-story">${escapeHtml(story.story).replace(/\n/g, '<br/>')}</div>
                        <div class="idea-date">📅 Posted on: ${new Date(story.created_at).toLocaleDateString()}</div>
                    </div>
                `).join('');
            } else {
                container.innerHTML = '<div class="error-message">You haven\'t shared any stories yet!</div>';
            }
        })
        .catch(error => console.error('Error:', error));
}

// Setup login form handler
function setupLoginForm() {
    const form = document.getElementById('loginForm');
    if (form) {
        form.onsubmit = function(e) {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            
            fetch('index.php?action=login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email, password: password })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    window.location.href = 'index.php?page=dashboard';
                } else {
                    document.getElementById('loginMessage').innerHTML = 
                        '<div class="error-message">' + data.message + '</div>';
                }
            });
        };
    }
}

// Setup register form handler
function setupRegisterForm() {
    const form = document.getElementById('registerForm');
    if (form) {
        form.onsubmit = function(e) {
            e.preventDefault();
            const formData = {
                fullname: document.getElementById('fullname').value,
                email: document.getElementById('regEmail').value,
                password: document.getElementById('regPassword').value,
                restaurant_name: document.getElementById('restaurant_name').value,
                cuisine_type: document.getElementById('cuisine_type').value,
                country: document.getElementById('country').value
            };
            
            fetch('index.php?action=register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    document.getElementById('registerMessage').innerHTML = 
                        '<div class="success-message">' + data.message + ' <a href="index.php?page=login">Login here</a></div>';
                    form.reset();
                } else {
                    document.getElementById('registerMessage').innerHTML = 
                        '<div class="error-message">' + data.message + '</div>';
                }
            });
        };
    }
}

// Setup idea submission form
function setupIdeaForm() {
    const form = document.getElementById('ideaForm');
    if (form) {
        form.onsubmit = function(e) {
            e.preventDefault();
            if (!confirm('Ready to share your success story?')) return;
            
            const formData = {
                title: document.getElementById('title').value,
                restaurant_name: document.getElementById('storyRestaurantName').value,
                cuisine_type: document.getElementById('storyCuisine').value,
                story: document.getElementById('story').value
            };
            
            fetch('index.php?action=submitIdea', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    document.getElementById('ideaMessage').innerHTML = 
                        '<div class="success-message">' + data.message + '</div>';
                    form.reset();
                    setTimeout(() => {
                        window.location.href = 'index.php?page=dashboard';
                    }, 2000);
                } else {
                    document.getElementById('ideaMessage').innerHTML = 
                        '<div class="error-message">' + data.message + '</div>';
                }
            });
        };
    }
}

// Filter stories by cuisine
function setupCuisineFilter() {
    const filter = document.getElementById('cuisineFilter');
    if (filter) {
        filter.addEventListener('change', function() {
            const selected = this.value;
            const cards = document.querySelectorAll('.idea-card');
            cards.forEach(card => {
                const cuisine = card.getAttribute('data-cuisine');
                card.style.display = (selected === '' || cuisine === selected) ? 'block' : 'none';
            });
        });
    }
}

// Search functionality
function searchIdeas() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const cards = document.querySelectorAll('.idea-card');
    let visibleCount = 0;
    
    cards.forEach(card => {
        const title = card.querySelector('h3')?.innerText.toLowerCase() || '';
        const story = card.querySelector('.idea-story')?.innerText.toLowerCase() || '';
        
        if (title.includes(searchTerm) || story.includes(searchTerm)) {
            card.style.display = 'block';
            visibleCount++;
        } else {
            card.style.display = 'none';
        }
    });
    
    if (visibleCount === 0 && searchTerm) {
        alert('No results found for "' + searchTerm + '"');
    }
}

// Show dynamic greeting
function showDynamicGreeting() {
    const greetingDiv = document.getElementById('greeting');
    if (greetingDiv) {
        const hour = new Date().getHours();
        let msg = hour < 12 ? 'Good morning' : (hour < 18 ? 'Good afternoon' : 'Good evening');
        greetingDiv.innerHTML = `
            <div class="welcome-banner">
                <h3>${msg}, Restaurant Owner! 🌍</h3>
                <p>Welcome to the global community of restaurant success stories</p>
            </div>
        `;
    }
}

// Password strength checker
function setupPasswordStrength() {
    const password = document.getElementById('regPassword');
    if (password) {
        password.addEventListener('keyup', function() {
            let strength = 0;
            const val = this.value;
            
            if (val.length >= 6) strength++;
            if (val.match(/[a-z]/)) strength++;
            if (val.match(/[A-Z]/)) strength++;
            if (val.match(/[0-9]/)) strength++;
            if (val.match(/[^a-zA-Z0-9]/)) strength++;
            
            const strengthText = ['Weak', 'Weak', 'Medium', 'Medium', 'Strong', 'Strong'][strength];
            const colors = ['red', 'red', 'orange', 'orange', 'green', 'green'];
            
            const indicator = document.getElementById('passwordStrength');
            indicator.innerHTML = 'Password Strength: <span style="color: ' + colors[strength] + '; font-weight: bold;">' + strengthText + '</span>';
        });
    }
}

// Character counter for story
function setupCharCounter() {
    const textarea = document.getElementById('story');
    const counter = document.getElementById('charCount');
    
    if (textarea && counter) {
        textarea.addEventListener('keyup', function() {
            const remaining = 2000 - this.value.length;
            counter.innerHTML = remaining + ' characters remaining';
            counter.style.color = remaining < 0 ? 'red' : (remaining < 100 ? 'orange' : '#666');
        });
    }
}

// Load more ideas
function loadMoreIdeas() {
    const btn = document.getElementById('loadMoreBtn');
    btn.innerHTML = 'Loading...';
    btn.disabled = true;
    
    setTimeout(() => {
        const container = document.getElementById('ideasContainer');
        const msg = document.createElement('div');
        msg.className = 'error-message';
        msg.innerHTML = 'You\'ve reached the end! Check back later for more stories.';
        container.appendChild(msg);
        btn.style.display = 'none';
    }, 1000);
}

// Escape HTML to prevent XSS
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// Setup all event listeners
function setupEventListeners() {
    setupCuisineFilter();
}

// Add CSS for welcome banner
const style = document.createElement('style');
style.textContent = `
    .welcome-banner {
        background: linear-gradient(135deg, #667eea, #764ba2);
        color: white;
        padding: 20px;
        border-radius: 10px;
        margin-bottom: 20px;
        text-align: center;
    }
    .welcome-banner h3 {
        margin-bottom: 10px;
    }
`;
document.head.appendChild(style);