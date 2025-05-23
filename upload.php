<?php
$baseDir = __DIR__ . '/uploads';

function safePath($relativePath) {
    $cleanPath = preg_replace('/[\/\\\\]+/', '/', $relativePath);
    $cleanPath = trim($cleanPath, '/');
    $parts = array_filter(explode('/', $cleanPath), function($part) {
        return $part !== '.' && $part !== '..';
    });
    return implode('/', $parts);
}

function processImageWithBlackBars($srcPath, $dstPath) {
    $maxSize = 264;

    [$origWidth, $origHeight, $imageType] = getimagesize($srcPath);
    switch ($imageType) {
        case IMAGETYPE_JPEG:
            $srcImage = imagecreatefromjpeg($srcPath);
            break;
        case IMAGETYPE_PNG:
            $srcImage = imagecreatefrompng($srcPath);
            break;
        case IMAGETYPE_GIF:
            $srcImage = imagecreatefromgif($srcPath);
            break;
        case IMAGETYPE_WEBP:
            $srcImage = imagecreatefromwebp($srcPath);
            break;
        default:
            return false;
    }

    $scale = min($maxSize / $origWidth, $maxSize / $origHeight);
    $newWidth = (int)($origWidth * $scale);
    $newHeight = (int)($origHeight * $scale);

    $canvas = imagecreatetruecolor($maxSize, $maxSize);
    $black = imagecolorallocate($canvas, 0, 0, 0);
    imagefill($canvas, 0, 0, $black);

    $dstX = (int)(($maxSize - $newWidth) / 2);
    $dstY = (int)(($maxSize - $newHeight) / 2);
    imagecopyresampled($canvas, $srcImage, $dstX, $dstY, 0, 0, $newWidth, $newHeight, $origWidth, $origHeight);

    // Save as JPEG to ensure uniform format
    return imagejpeg($canvas, $dstPath, 90);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($_FILES['image']) && isset($_POST['folder']) && isset($_POST['filename'])) {
        $folder = safePath($_POST['folder']);
        $filename = pathinfo($_POST['filename'], PATHINFO_FILENAME) . '.jpg'; // Save as .jpg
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

        $tempPath = $file['tmp_name'];
        $targetPath = $targetDir . '/' . $filename;

        if (processImageWithBlackBars($tempPath, $targetPath)) {
            echo json_encode(['success' => true, 'path' => 'uploads/' . $folder . '/' . $filename]);
        } else {
            http_response_code(500);
            echo json_encode(['error' => 'Image processing failed.']);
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
