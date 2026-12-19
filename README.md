# Kuro & Jade | Alta Cocina Japonesa y China

**Kuro & Jade** es una plataforma web para restaurante de alta cocina asiática (japonesa y china) construida con HTML, CSS (Tailwind CSS), JavaScript, PHP y MySQL. Permite explorar el menú, gestionar un carrito de compras persistente, realizar pedidos (a domicilio o para recoger en sucursal) y registrar reservaciones directamente en la base de datos.

---

## Características Principales

* **Menú interactivo y completo:** Vista principal (`index.html`) y carta extendida (`menu-completo.html`) con platillos cargados desde MySQL.
* **Carrito de compras persistente:** Panel lateral (*Tu Pedido Gourmet*) con almacenamiento en `localStorage` para conservar los platillos aunque se recargue la página.
* **Opciones de entrega y pago:**
  * Entrega a **domicilio** (con campos de dirección y costo de envío) o **Pick-Up en sucursal**.
  * Métodos de pago: **Efectivo** (con cálculo de cambio), **Tarjeta** (terminal o pasarela) y **Transferencia SPEI**.
* **Confirmación de pedidos:** Registro en la tabla `pedidos` mediante `api/crear_pedido.php` y redirección automática a `pedido-confirmado.html` con folio real y resumen de la orden.
* **Sistema de reservaciones:** Formulario con fecha, horario, número de comensales, zona preferida y peticiones especiales, guardado en la tabla `reservaciones` mediante `api/crear_reservacion.php`.
* **Reseñas:** Sección de opiniones de clientes conectada a `api/resenas.php`.

---

## Requisitos Previos

* [XAMPP](https://www.apachefriends.org/) instalado (con **Apache** y **MySQL**).
* Navegador web moderno (Edge, Chrome, Firefox, etc.).
* **MySQL configurado en el puerto `3307`** (si tu XAMPP usa el puerto por defecto `3306`, actualiza el valor de `$port` en los archivos PHP dentro de `api/`).

---

## Cómo Iniciarlo en XAMPP

1. **Ubicar el proyecto en `htdocs`:**
   Copia o clona la carpeta del proyecto dentro de la carpeta `htdocs` de XAMPP, por ejemplo:
   ```text
   C:\xampp\htdocs\Restuaruante China - Japon\
   ```

2. **Encender los servicios en XAMPP:**
   * Abre **XAMPP Control Panel**.
   * Haz clic en **Start** en **Apache**.
   * Haz clic en **Start** en **MySQL**.

3. **Configurar la base de datos en phpMyAdmin:**
   * Abre en tu navegador:
     ```text
     http://localhost/phpmyadmin
     ```
   * Crea (o selecciona) la base de datos **`kuro_jade_db`**.
   * Asegúrate de contar con las tablas:
     * `platillos`
     * `resenas`
     * `pedidos`
     * `reservaciones`
   * *(Opcional)* Si necesitas crear la tabla `reservaciones`, ejecuta en la pestaña **SQL**:
     ```sql
     USE kuro_jade_db;

     CREATE TABLE IF NOT EXISTS reservaciones (
         id INT AUTO_INCREMENT PRIMARY KEY,
         codigo_reserva VARCHAR(20) NOT NULL UNIQUE,
         nombre_completo VARCHAR(120) NOT NULL,
         contacto VARCHAR(150) NOT NULL,
         fecha_reserva DATE NOT NULL,
         horario VARCHAR(80) NOT NULL,
         comensales VARCHAR(40) NOT NULL,
         zona VARCHAR(60) NOT NULL,
         peticiones_especiales TEXT NULL,
         estado VARCHAR(30) NOT NULL DEFAULT 'Confirmada',
         creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
     ```

---

## Cómo Abrirlo en el Navegador

Con **Apache** y **MySQL** encendidos en XAMPP, abre cualquiera de estas direcciones en tu navegador:

* **Página principal:**
  ```text
  http://localhost/Restuaruante%20China%20-%20Japon/index.html
  ```
* **Menú completo:**
  ```text
  http://localhost/Restuaruante%20China%20-%20Japon/menu-completo.html
  ```

*(Si cambiaste el nombre de la carpeta en `htdocs`, reemplaza `Restuaruante%20China%20-%20Japon` por el nombre de tu carpeta).*

---

## Estructura del Proyecto

```text
Restuaruante China - Japon/
├── api/
│   ├── crear_pedido.php        # Guarda pedidos en la tabla `pedidos`
│   ├── crear_reservacion.php   # Guarda reservaciones en la tabla `reservaciones`
│   ├── get_platillos.php       # Obtiene el menú desde la tabla `platillos`
│   └── resenas.php             # Gestión de reseñas
├── img/
│   └── platillos/              # Imágenes de los platillos
├── index.html                  # Página principal
├── menu-completo.html          # Carta completa
├── pedido-confirmado.html      # Página de confirmación de pedido
├── privacidad.html             # Aviso de privacidad
├── terminos.html               # Términos y condiciones
├── script.js                   # Lógica del carrito, checkout y reservaciones
├── stile.css                   # Estilos personalizados
└── README.md                   # Documentación del proyecto
```
