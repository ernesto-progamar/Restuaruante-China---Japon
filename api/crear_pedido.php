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
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'JSON inválido']);
    exit;
}

$clienteNombre   = trim($data['cliente_nombre'] ?? '');
$clienteTelefono = trim($data['cliente_telefono'] ?? '');
$tipoEntrega     = ($data['tipo_entrega'] ?? 'domicilio') === 'recoger' ? 'recoger' : 'domicilio';
$direccion       = trim($data['direccion'] ?? '');
$metodoPago      = trim($data['metodo_pago'] ?? 'Efectivo');
$detallePago     = trim($data['detalle_pago'] ?? '');
$subtotal        = (float) ($data['subtotal'] ?? 0);
$envio           = (float) ($data['envio'] ?? 0);
$total           = (float) ($data['total'] ?? ($subtotal + $envio));
$items           = $data['items'] ?? [];

if ($clienteNombre === '' || $clienteTelefono === '') {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Nombre y teléfono son obligatorios']);
    exit;
}

if (!is_array($items) || count($items) === 0) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'El carrito está vacío']);
    exit;
}

$host = '127.0.0.1';
$port = 3307;
$db   = 'kuro_jade_db';
$user = 'root';
$pass = ''; // Ajusta si tu MySQL tiene contraseña

$mysqli = @new mysqli($host, $user, $pass, $db, $port);
if ($mysqli->connect_errno) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Error de conexión a MySQL']);
    exit;
}
$mysqli->set_charset('utf8mb4');

$folio = 'ORD-' . random_int(1000, 9999);
$itemsJson = json_encode($items, JSON_UNESCAPED_UNICODE);

$stmt = $mysqli->prepare(
    'INSERT INTO pedidos
     (folio, cliente_nombre, cliente_telefono, tipo_entrega, direccion, metodo_pago, detalle_pago, subtotal, envio, total, items_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
);

if (!$stmt) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Error al preparar la consulta']);
    exit;
}

$direccionParam = $direccion !== '' ? $direccion : 'Pick-Up Sucursal';
$detalleParam   = $detallePago !== '' ? $detallePago : $metodoPago;

$stmt->bind_param(
    'sssssssddds',
    $folio,
    $clienteNombre,
    $clienteTelefono,
    $tipoEntrega,
    $direccionParam,
    $metodoPago,
    $detalleParam,
    $subtotal,
    $envio,
    $total,
    $itemsJson
);

if (!$stmt->execute()) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'No se pudo guardar el pedido']);
    exit;
}

echo json_encode([
    'ok' => true,
    'id' => $mysqli->insert_id,
    'folio' => $folio
]);

$stmt->close();
$mysqli->close();
