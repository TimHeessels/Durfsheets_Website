<?php
// Set the content type as JSON
header('Content-Type: application/json');

// Get folder name from the query string (e.g., user123, date, etc.)
$folderName = isset($_GET['folder']) ? basename($_GET['folder']) : 'default_user';
$targetDir = "uploads/$folderName/";

// Create folder if it doesn't exist
if (!file_exists($targetDir)) {
    mkdir($targetDir, 0777, true);  // Creates the folder if it doesn't exist
}

// Clear the folder by deleting all existing files
$files = array_diff(scandir($targetDir), array('.', '..'));  // Get all files except . and ..
foreach ($files as $file) {
    $filePath = $targetDir . $file;
    if (is_file($filePath)) {
        unlink($filePath);  // Delete the file
    }
}

$maxFileSize = 5 * 1024 * 1024; // 5MB
$allowedTypes = ['jpg', 'jpeg', 'png', 'gif'];

$response = ['status' => 'error', 'message' => 'No file uploaded.'];

if (isset($_FILES["image"])) {
    $file = $_FILES["image"];
    $fileName = basename($file["name"]);
    $targetFile = $targetDir . $fileName;
    $fileSize = $file["size"];
    $fileType = strtolower(pathinfo($targetFile, PATHINFO_EXTENSION));

    // Check file size
    if ($fileSize > $maxFileSize) {
        $response['message'] = 'File too large. Max size is 5MB.';
        echo json_encode($response);
        exit;
    }

    // Check file type
    if (!in_array($fileType, $allowedTypes)) {
        $response['message'] = 'Invalid file type. Only JPG, JPEG, PNG, and GIF are allowed.';
        echo json_encode($response);
        exit;
    }

    // Optional: check if it's a valid image
    $check = getimagesize($file["tmp_name"]);
    if ($check === false) {
        $response['message'] = 'File is not a valid image.';
        echo json_encode($response);
        exit;
    }

    // Attempt to move the uploaded file
    if (move_uploaded_file($file["tmp_name"], $targetFile)) {
        $response['status'] = 'success';
        $response['imageUrl'] = $targetFile;
    } else {
        $response['message'] = 'Error moving file. Check permissions.';
    }
}

echo json_encode($response);