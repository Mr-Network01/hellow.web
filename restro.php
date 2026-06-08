<?php
// Database configuration - SECURITY LAYER
$host = 'localhost';
$dbname = 'restaurant_connect';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
} catch(PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed']);
    exit;
}
?>
<?php
// Helper functions - SECURITY LAYER

function isLoggedIn() {
    return isset($_SESSION['user_id']);
}

function sanitizeInput($data) {
    return htmlspecialchars(trim($data), ENT_QUOTES, 'UTF-8');
}

function getAllStories($pdo) {
    $stmt = $pdo->query("
        SELECT s.*, u.fullname, u.country 
        FROM success_ideas s 
        JOIN users u ON s.user_id = u.id 
        ORDER BY s.created_at DESC
    ");
    return $stmt->fetchAll();
}

function getUserStories($pdo, $user_id) {
    $stmt = $pdo->prepare("SELECT * FROM success_ideas WHERE user_id = ? ORDER BY created_at DESC");
    $stmt->execute([$user_id]);
    return $stmt->fetchAll();
}

function validateEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL);
}

function validatePassword($password) {
    return strlen($password) >= 6;
}
?>
<?php
// All server-side handlers - PHP ONLY, NO HTML

require_once 'db_connect.php';
require_once 'functions.php';

// Handle login request
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_GET['action']) && $_GET['action'] === 'login') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['email']) || !isset($input['password'])) {
        echo json_encode(['success' => false, 'message' => 'Missing credentials']);
        exit;
    }
    
    $email = $input['email'];
    $password = $input['password'];
    
    $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    
    if ($user && password_verify($password, $user['password'])) {
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['fullname'] = $user['fullname'];
        $_SESSION['restaurant_name'] = $user['restaurant_name'];
        
        echo json_encode(['success' => true, 'message' => 'Login successful']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Invalid email or password']);
    }
    exit;
}

// Handle registration request
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_GET['action']) && $_GET['action'] === 'register') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    $fullname = sanitizeInput($input['fullname'] ?? '');
    $email = sanitizeInput($input['email'] ?? '');
    $password = $input['password'] ?? '';
    $restaurant_name = sanitizeInput($input['restaurant_name'] ?? '');
    $cuisine_type = sanitizeInput($input['cuisine_type'] ?? '');
    $country = sanitizeInput($input['country'] ?? '');
    
    // Validation
    if (empty($fullname) || empty($email) || empty($password)) {
        echo json_encode(['success' => false, 'message' => 'All fields are required']);
        exit;
    }
    
    if (!validateEmail($email)) {
        echo json_encode(['success' => false, 'message' => 'Invalid email format']);
        exit;
    }
    
    if (!validatePassword($password)) {
        echo json_encode(['success' => false, 'message' => 'Password must be at least 6 characters']);
        exit;
    }
    
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    try {
        $stmt = $pdo->prepare("INSERT INTO users (fullname, email, password, restaurant_name, cuisine_type, country) 
                               VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$fullname, $email, $hashedPassword, $restaurant_name, $cuisine_type, $country]);
        
        echo json_encode(['success' => true, 'message' => 'Registration successful']);
    } catch(PDOException $e) {
        echo json_encode(['success' => false, 'message' => 'Email already exists']);
    }
    exit;
}

// Handle idea submission
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_GET['action']) && $_GET['action'] === 'submitIdea') {
    if (!isLoggedIn()) {
        echo json_encode(['success' => false, 'message' => 'Please login first']);
        exit;
    }
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    $title = sanitizeInput($input['title'] ?? '');
    $story = sanitizeInput($input['story'] ?? '');
    $cuisine_type = sanitizeInput($input['cuisine_type'] ?? '');
    $restaurant_name = sanitizeInput($input['restaurant_name'] ?? '');
    $user_id = $_SESSION['user_id'];
    
    if (empty($title) || empty($story)) {
        echo json_encode(['success' => false, 'message' => 'Title and story are required']);
        exit;
    }
    
    $stmt = $pdo->prepare("INSERT INTO success_ideas (user_id, title, story, cuisine_type, restaurant_name) 
                           VALUES (?, ?, ?, ?, ?)");
    $stmt->execute([$user_id, $title, $story, $cuisine_type, $restaurant_name]);
    
    echo json_encode(['success' => true, 'message' => 'Success story shared!']);
    exit;
}

// Get all stories (GET request)
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'getStories') {
    $stories = getAllStories($pdo);
    echo json_encode(['stories' => $stories]);
    exit;
}

// Get user's stories
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'getMyStories') {
    if (!isLoggedIn()) {
        echo json_encode(['stories' => []]);
        exit;
    }
    
    $stories = getUserStories($pdo, $_SESSION['user_id']);
    echo json_encode(['stories' => $stories]);
    exit;
}

// Check authentication status
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'checkAuth') {
    echo json_encode([
        'loggedIn' => isLoggedIn(),
        'fullname' => $_SESSION['fullname'] ?? ''
    ]);
    exit;
}
?>
<?php
// Main Router - PHP ONLY, NO HTML
// This file handles all server-side logic and security

require_once 'includes/handlers.php';

// If this is an API request, handlers.php already processed it
if (isset($_GET['action'])) {
    exit;
}

// Otherwise, load the appropriate XHTML template
$page = isset($_GET['page']) ? $_GET['page'] : 'home';

// Security: Only allow specific pages
$allowed_pages = ['home', 'login', 'register', 'dashboard', 'submit'];
if (!in_array($page, $allowed_pages)) {
    $page = 'home';
}

// Load header XHTML
readfile('xhtml/header.xhtml');

// Load page content XHTML
readfile("xhtml/{$page}.xhtml");

// Load footer XHTML
readfile('xhtml/footer.xhtml');
?>
<?php
// Logout handler - PHP ONLY
session_start();
session_destroy();
header("Location: index.php?page=home");
exit;
?>