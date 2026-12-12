<?php
header('Content-Type: application/json; charset=utf-8');

try {
    $pdo = new PDO(
        'mysql:host=127.0.0.1;port=3307;dbname=kuro_jade_db;charset=utf8mb4',
        'root',
        '',
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $stmt = $pdo->query("
            SELECT
                id,
                nombre AS name,
                COALESCE(platillo, '') AS dish,
                calificacion AS rating,
                comentario AS comment,
                DATE_FORMAT(creado_en, '%d/%m/%Y') AS date
            FROM resenas
            WHERE visible = 1
            ORDER BY id DESC
        ");
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true);

        $nombre = trim($input['name'] ?? '');
        $platillo = trim($input['dish'] ?? '');
        $calificacion = (int)($input['rating'] ?? 5);
        $comentario = trim($input['comment'] ?? '');

        if ($nombre === '' || $comentario === '' || $calificacion < 1 || $calificacion > 5) {
            http_response_code(400);
            echo json_encode(['error' => 'Datos de reseña inválidos']);
            exit;
        }

        $stmt = $pdo->prepare("
            INSERT INTO resenas (nombre, platillo, calificacion, comentario)
            VALUES (:nombre, :platillo, :calificacion, :comentario)
        ");
        $stmt->execute([
            ':nombre' => $nombre,
            ':platillo' => $platillo !== '' ? $platillo : null,
            ':calificacion' => $calificacion,
            ':comentario' => $comentario
        ]);

        echo json_encode([
            'ok' => true,
            'review' => [
                'id' => (int)$pdo->lastInsertId(),
                'name' => $nombre,
                'dish' => $platillo,
                'rating' => $calificacion,
                'comment' => $comentario,
                'date' => date('d/m/Y')
            ]
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    http_response_code(405);
    echo json_encode(['error' => 'Método no permitido']);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}
