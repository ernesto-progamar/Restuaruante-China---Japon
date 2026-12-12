<?php
header('Content-Type: application/json; charset=utf-8');

try {
    $pdo = new PDO(
        'mysql:host=127.0.0.1;port=3307;dbname=kuro_jade_db;charset=utf8mb4',
        'root',
        '',
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );

    $stmt = $pdo->query("
        SELECT
            id,
            nombre AS name,
            categoria AS category,
            CAST(precio AS FLOAT) AS price,
            CASE
                WHEN categoria = 'japonesa' THEN 'Japón'
                WHEN categoria = 'china' THEN 'China'
                ELSE 'Fusión'
            END AS origin,
            'Especialidad' AS subtag,
            CASE
                WHEN descripcion IS NOT NULL AND TRIM(descripcion) <> '' THEN descripcion
                ELSE 'Platillo preparado al momento en nuestra cocina.'
            END AS description,
            CASE
                WHEN imagen IS NOT NULL AND TRIM(imagen) <> '' THEN imagen
                ELSE 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?auto=format&fit=crop&w=800&q=80'
            END AS image
        FROM platillos
        WHERE disponible = 1
        ORDER BY id ASC
    ");

    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC), JSON_UNESCAPED_UNICODE);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}
