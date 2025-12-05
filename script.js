// ===== GLOBAL VARIABLES =====
let uploadedFile = null;
let startTime = null;
const DEFAULT_ICON_SIZE = 128;

// ===== THEME MANAGEMENT =====
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
    
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    const icon = document.querySelector('#themeToggle i');
    icon.className = theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
}

// ===== FILE UPLOAD HANDLING =====
function initFileUpload() {
    const fileInput = document.getElementById('pythonFile');
    const browseBtn = document.getElementById('browseBtn');
    const dropArea = document.getElementById('dropArea');
    const generateBtn = document.getElementById('generateBtn');
    
    // Browse button click
    browseBtn.addEventListener('click', () => fileInput.click());
    
    // File input change
    fileInput.addEventListener('change', handleFileSelect);
    
    // Drag and drop events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, preventDefaults, false);
    });
    
    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    ['dragenter', 'dragover'].forEach(eventName => {
        dropArea.addEventListener(eventName, () => {
            dropArea.classList.add('dragover');
        });
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, () => {
            dropArea.classList.remove('dragover');
        });
    });
    
    // Handle drop
    dropArea.addEventListener('drop', handleDrop);
    
    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        
        if (files.length > 0) {
            handleFile(files[0]);
        }
    }
    
    function handleFileSelect(e) {
        const files = e.target.files;
        if (files.length > 0) {
            handleFile(files[0]);
        }
    }
    
    function handleFile(file) {
        // Validate file
        if (!file.name.endsWith('.py')) {
            addLog('Only .py files are allowed!', 'error');
            return;
        }
        
        if (file.size > 1024 * 1024) { // 1MB
            addLog('Warning: Python file is large (>1MB). This may affect generation time.', 'warning');
        }
        
        uploadedFile = file;
        updateFilePreview(file);
        updateProjectSettings(file);
        generateBtn.disabled = false;
        
        // Calculate and display checksum
        calculateChecksum(file);
    }
}

function updateFilePreview(file) {
    const filePreview = document.getElementById('filePreview');
    const fileSize = formatFileSize(file.size);
    
    filePreview.innerHTML = `
        <div class="file-preview-item">
            <i class="fas fa-file-code"></i>
            <div class="file-details">
                <div class="file-name">${file.name}</div>
                <div class="file-size">${fileSize}</div>
            </div>
            <button class="remove-file" title="Remove file">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    filePreview.classList.remove('hidden');
    
    // Add remove file functionality
    filePreview.querySelector('.remove-file').addEventListener('click', () => {
        uploadedFile = null;
        filePreview.classList.add('hidden');
        document.getElementById('generateBtn').disabled = true;
        document.getElementById('pythonFile').value = '';
        addLog('File removed', 'info');
    });
    
    addLog(`Python file loaded: ${file.name} (${fileSize})`, 'success');
}

function updateProjectSettings(file) {
    // Auto-detect project name from filename
    const fileName = file.name.replace('.py', '');
    const appTitle = fileName.charAt(0).toUpperCase() + fileName.slice(1).replace(/_/g, ' ');
    const packageName = `org.${fileName.toLowerCase().replace(/[^a-z0-9]/g, '')}.app`;
    
    document.getElementById('appTitle').value = appTitle;
    document.getElementById('packageName').value = packageName;
}

// ===== LOG MANAGEMENT =====
function addLog(message, type = 'info') {
    const logOutput = document.getElementById('logOutput');
    const logEntry = document.createElement('div');
    
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    logEntry.className = `log-entry ${type}`;
    logEntry.innerHTML = `<span class="timestamp">[${timestamp}]</span> ${message}`;
    
    logOutput.appendChild(logEntry);
    logOutput.scrollTop = logOutput.scrollHeight;
}

function clearLogs() {
    document.getElementById('logOutput').innerHTML = 
        '<div class="log-entry info">Starting generation...</div>';
}

// ===== UTILITY FUNCTIONS =====
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function calculateChecksum(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        const content = e.target.result;
        const hash = CryptoJS.SHA256(content).toString(CryptoJS.enc.Hex);
        document.getElementById('checksum').textContent = hash.substring(0, 16) + '...';
        document.getElementById('fileSize').textContent = formatFileSize(file.size);
    };
    reader.readAsBinaryString(file);
}

function sanitizePythonCode(code) {
    // Remove Windows carriage returns
    code = code.replace(/\r/g, '');
    
    // Remove UTF-8 BOM if present
    if (code.charCodeAt(0) === 0xFEFF) {
        code = code.substring(1);
    }
    
    // Ensure newline at end of file
    if (!code.endsWith('\n')) {
        code += '\n';
    }
    
    return code;
}

// ===== ICON GENERATION =====
function generateDefaultIcon() {
    return new Promise((resolve) => {
        const canvas = document.createElement('canvas');
        canvas.width = DEFAULT_ICON_SIZE;
        canvas.height = DEFAULT_ICON_SIZE;
        const ctx = canvas.getContext('2d');
        
        // Gradient background
        const gradient = ctx.createLinearGradient(0, 0, DEFAULT_ICON_SIZE, DEFAULT_ICON_SIZE);
        gradient.addColorStop(0, '#3b82f6');
        gradient.addColorStop(1, '#8b5cf6');
        
        // Draw rounded rectangle background
        ctx.fillStyle = gradient;
        roundRect(ctx, 0, 0, DEFAULT_ICON_SIZE, DEFAULT_ICON_SIZE, 24);
        ctx.fill();
        
        // Draw Python logo
        ctx.fillStyle = 'white';
        ctx.font = 'bold 64px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Py', DEFAULT_ICON_SIZE/2, DEFAULT_ICON_SIZE/2);
        
        // Convert to base64 PNG
        canvas.toBlob(blob => {
            const reader = new FileReader();
            reader.onloadend = () => {
                resolve(reader.result.split(',')[1]); // Return base64 data
            };
            reader.readAsDataURL(blob);
        }, 'image/png');
    });
}

function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

// ===== BUILDOZER.SPEC GENERATION =====
function generateBuildozerSpec(settings) {
    const spec = `
[app]

# Title of your application
title = ${settings.title}

# Package name
package.name = ${settings.packageName}

# Package domain (needed for android)
package.domain = ${settings.packageDomain}

# Source code where the main.py lives
source.dir = .

# Source files to include (each file/folder/glob pattern must be separated by comma)
source.include_exts = py,png,jpg,jpeg,kv,atlas

# Requirements
requirements = python3,kivy

# Android API Level
android.api = 31

# Minimum Android API
android.minapi = 21

# Android SDK version to use
android.sdk = 28

# Android NDK version to use
android.ndk = 23b

# Orientation (portrait, landscape, or all)
orientation = ${settings.orientation}

# Fullscreen (0 = window, 1 = fullscreen)
fullscreen = 0

# Log level (2 = verbose, 1 = info, 0 = warning)
log_level = 2

# Auto-accept Android SDK licenses
android.accept_sdk_license = True

# Presplash screen (optional)
#presplash.filename = %(source.dir)s/assets/presplash.png

# Icon file
icon.filename = %(source.dir)s/icons/android-icon.png

# Application version (optional)
#version = 1.0

# Author information (optional)
#author = Your Name

# Supported architectures (arm64-v8a is recommended for modern devices)
android.arch = arm64-v8a

# ==================================================
# DON'T EDIT BELOW THIS LINE UNLESS YOU KNOW WHAT YOU'RE DOING
# ==================================================
`;
    return spec.trim();
}

// ===== ZIP GENERATION =====
async function generateProjectZip() {
    if (!uploadedFile) {
        addLog('No file uploaded!', 'error');
        return;
    }
    
    try {
        startTime = performance.now();
        clearLogs();
        addLog('Starting Android project generation...', 'info');
        
        // Read and sanitize Python file
        addLog('Reading Python file...', 'info');
        const pythonContent = await readFileAsText(uploadedFile);
        const sanitizedContent = sanitizePythonCode(pythonContent);
        
        // Get project settings
        const settings = {
            title: document.getElementById('appTitle').value || 'MyPythonApp',
            packageName: document.getElementById('packageName').value || 'org.test.pythonapp',
            packageDomain: document.getElementById('packageName').value.split('.').slice(0, -1).join('.') || 'org.test',
            orientation: document.getElementById('orientation').value
        };
        
        // Generate icon
        addLog('Generating Android icon...', 'info');
        const iconBase64 = await generateDefaultIcon();
        
        // Generate buildozer.spec
        addLog('Creating buildozer.spec...', 'info');
        const buildozerSpec = generateBuildozerSpec(settings);
        
        // Create ZIP
        addLog('Creating project structure...', 'info');
        const zip = new JSZip();
        
        // Create folders
        const assetsFolder = zip.folder("assets");
        const iconsFolder = zip.folder("icons");
        
        // Add main.py
        addLog('Adding main.py...', 'info');
        zip.file("main.py", sanitizedContent);
        
        // Add buildozer.spec
        addLog('Adding buildozer.spec...', 'info');
        zip.file("buildozer.spec", buildozerSpec);
        
        // Add icon
        addLog('Adding Android icon...', 'info');
        zip.file("icons/android-icon.png", iconBase64, {base64: true});
        
        // Add README
        addLog('Creating README...', 'info');
        const readme = generateReadme(settings.title);
        zip.file("README.md", readme);
        
        // Add .gitignore
        addLog('Adding .gitignore...', 'info');
        const gitignore = generateGitignore();
        zip.file(".gitignore", gitignore);
        
        // Generate ZIP file
        addLog('Packaging ZIP file...', 'info');
        const zipBlob = await zip.generateAsync({type: "blob"});
        
        // Trigger download
        addLog('Initiating download...', 'info');
        triggerDownload(zipBlob, `${settings.title.replace(/\s+/g, '_')}_android_project.zip`);
        
        // Calculate generation time
        const endTime = performance.now();
        const generationTime = endTime - startTime;
        document.getElementById('generationTime').textContent = `${Math.round(generationTime)}ms`;
        
        addLog('Project generated successfully!', 'success');
        addLog('Extract the ZIP and run: buildozer -v android debug', 'info');
        
    } catch (error) {
        addLog(`Error: ${error.message}`, 'error');
        console.error('Generation error:', error);
    }
}

function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => resolve(e.target.result);
        reader.onerror = e => reject(new Error('Failed to read file'));
        reader.readAsText(file, 'UTF-8');
    });
}

function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function generateReadme(appTitle) {
    return `# ${appTitle} - Android Build

This is an Android project generated by the Python → Android Project Generator.

## How to Build

1. Install Buildozer:
   \`\`\`bash
   pip install buildozer
   \`\`\`

2. Install Android SDK and NDK (required by Buildozer)

3. Build the APK:
   \`\`\`bash
   buildozer -v android debug
   \`\`\`

4. Find your APK in the \`bin/\` directory

## Project Structure
- \`main.py\` - Your Python application
- \`buildozer.spec\` - Build configuration
- \`assets/\` - Asset files (optional)
- \`icons/\` - Application icons

## Requirements
- Python 3.x
- Kivy framework
- Buildozer
- Android SDK/NDK

## Notes
- Modify \`buildozer.spec\` for custom configuration
- Add assets to the \`assets/\` folder
- Replace \`icons/android-icon.png\` with your own icon

Happy coding! 🚀
`;
}

function generateGitignore() {
    return `.buildozer/
bin/
*.pyc
__pycache__/
*.log
.DS_Store
*.apk
*.aab
`;
}

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    // Initialize theme
    initTheme();
    
    // Initialize file upload
    initFileUpload();
    
    // Initialize generate button
    document.getElementById('generateBtn').addEventListener('click', generateProjectZip);
    
    // Initialize stats
    document.getElementById('fileSize').textContent = '-';
    document.getElementById('checksum').textContent = '-';
    document.getElementById('generationTime').textContent = '-';
    
    // Initial log message
    addLog('Ready to generate Android project. Upload a .py file to begin.', 'info');
    
    // Add some example log entries to show formatting
    setTimeout(() => {
        addLog('Drag and drop your Python file or click "Browse Files"', 'info');
    }, 500);
});