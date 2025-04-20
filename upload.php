<?php
$baseDir = __DIR__ . '/uploads';

function safePath($relativePath) {
    // Prevent directory traversal: normalize, strip out ".."
    $cleanPath = preg_replace('/[\/\\\\]+/', '/', $relativePath);
    $cleanPath = trim($cleanPath, '/');
    $parts = array_filter(explode('/', $cleanPath), function($part) {
        return $part !== '.' && $part !== '..';
    });
    return implode('/', $parts);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($_FILES['image']) && isset($_POST['folder']) && isset($_POST['filename'])) {
        $folder = safePath($_POST['folder']);
        $filename = basename($_POST['filename']);
        $targetDir = $baseDir . '/' . $folder;

        if (!is_dir($targetDir)) {
            mkdir($targetDir, 0755, true);
        }

        $file = $_FILES['image'];
        $fileType = mime_content_type($file['tmp_name']);
        $allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

        if (!in_array($fileType, $allowedTypes)) {
            http_response_code(400);
            echo json_encode(['error' => 'Only image files are allowed.']);
            exit;
        }

        if ($file['size'] > 5 * 1024 * 1024) {
            http_response_code(400);
            echo json_encode(['error' => 'File must be under 5MB.']);
            exit;
        }

        $targetPath = $targetDir . '/' . $filename;

        if (move_uploaded_file($file['tmp_name'], $targetPath)) {
            echo json_encode(['success' => true, 'path' => 'uploads/' . $folder . '/' . $filename]);
        } else {
            http_response_code(500);
            echo json_encode(['error' => 'Upload failed.']);
        }
        exit;
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    parse_str(file_get_contents("php://input"), $data);
    $type = $data['type'] ?? '';
    $target = $data['target'] ?? '';

    if (!$target) {
        http_response_code(400);
        echo json_encode(['error' => 'No target specified']);
        exit;
    }

    $cleanTarget = realpath($baseDir . '/' . safePath($target));

    if (!$cleanTarget || strpos($cleanTarget, realpath($baseDir)) !== 0) {
        http_response_code(403);
        echo json_encode(['error' => 'Invalid path']);
        exit;
    }

    if ($type === 'file' && is_file($cleanTarget)) {
        unlink($cleanTarget);
        echo json_encode(['success' => true]);
    } elseif ($type === 'folder' && is_dir($cleanTarget)) {
        $files = glob($cleanTarget . '/*');
        foreach ($files as $file) {
            is_file($file) && unlink($file);
        }
        rmdir($cleanTarget);
        echo json_encode(['success' => true]);
    } else {
        http_response_code(404);
        echo json_encode(['error' => 'File or folder not found']);
    }
    exit;
}
