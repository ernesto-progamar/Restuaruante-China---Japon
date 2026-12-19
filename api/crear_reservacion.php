<?php
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Método no permitido']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if (!is_array($data)) {
    $data = $_POST;
}

$nombre = trim($data['nombre_completo'] ?? '');
$contacto = trim($data['contacto'] ?? '');
$fecha = trim($data['fecha_reserva'] ?? '');
$horario = trim($data['horario'] ?? '');
$comensales = trim($data['comensales'] ?? '');
$zona = trim($data['zona'] ?? 'Barra de Sushi');
$peticiones = trim($data['peticiones_especiales'] ?? '');

if ($nombre === '' || $contacto === '' || $fecha === '' || $horario === '' || $comensales === '') {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Faltan campos obligatorios']);
    exit;
}

// Normaliza DD/MM/YYYY a YYYY-MM-DD si viene con barras
if (preg_match('/^(\d{2})\/(\d{2})\/(\d{4})$/', $fecha, $m)) {
    $fecha = "{$m[3]}-{$m[2]}-{$m[1]}";
}

$host = '127.0.0.1';
$port = 3307;
$db   = 'kuro_jade_db';
$user = 'root';
$pass = ''; // Ajusta si tu MySQL local tiene contraseña

$mysqli = @new mysqli($host, $user, $pass, $db, $port);
if ($mysqli->connect_errno) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Error de conexión a MySQL']);
    exit;
}
$mysqli->set_charset('utf8mb4');

$codigo = 'KJ-' . random_int(1000, 9999);

$stmt = $mysqli->prepare(
    'INSERT INTO reservaciones
     (codigo_reserva, nombre_completo, contacto, fecha_reserva, horario, comensales, zona, peticiones_especiales)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
);

if (!$stmt) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Error al preparar consulta']);
    exit;
}

$peticionesParam = $peticiones !== '' ? $peticiones : null;
$stmt->bind_param(
    'ssssssss',
    $codigo,
    $nombre,
    $contacto,
    $fecha,
    $horario,
    $comensales,
    $zona,
    $peticionesParam
);

if (!$stmt->execute()) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'No se pudo guardar la reservación']);
    exit;
}

echo json_encode([
    'ok' => true,
    'id' => $mysqli->insert_id,
    'codigo_reserva' => $codigo,
    'fecha_reserva' => $fecha
]);

$stmt->close();
$mysqli->close();