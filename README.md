# GCM Suplementos · web propia con pedidos por WhatsApp

Réplica de la tienda de Tiendanube (tema Lima) hecha en HTML, CSS y JS, sin servidor: se publica gratis en GitHub Pages.

El cliente arma el carrito, completa sus datos, elige si está en San Juan o en otra provincia y cómo pagar, y el pedido completo le llega a GCM por WhatsApp.

## Archivos que vas a tocar

| Archivo | Para qué |
|---|---|
| `config.js` | WhatsApp, datos de transferencia, local y horario, anuncios, banners, categorías, destacados, Pixel de Meta |
| `productos.js` | Productos, precios, sabores, stock, fotos y descripciones |
| `img/` | Fotos y banners |

## Reglas que trae

- "Precio de venta" = precio con tarjeta. El de transferencia sale solo con 20% OFF y se muestra primero y más grande.
- 6 cuotas sin interés en todos los productos (se cobran con link de pago de Mercado Pago).
- Efectivo solo si el cliente elige San Juan.
- Envío: retiro sin cargo en el local o envío a cotizar por WhatsApp (San Juan y resto del país).
- `promoCantidad` en un producto: descuento extra llevando N o más (ej. One Fit 200 g: 20% comprando 2).
- Las direcciones de Tiendanube siguen andando (`/productos/<producto>/`, `/creatinas/`, `/contacto/`) gracias a `404.html`.

## Publicar

GitHub Pages: Settings > Pages > Deploy from a branch > `main` / `(root)`. Cada cambio en `main` se publica solo.
Para usar gcmsuplementos.com: agregar el archivo `CNAME` con el dominio y apuntar el DNS de DonWeb a GitHub Pages.

## Conexión con la app de gestión (opcional)

Poné la URL /exec de la app en `urlApp` de `config.js`. La web pide `?api=web` (precio, stock y stock por sabor por SKU) y manda cada pedido por POST con `accion: "pedidoWeb"`.

## Animaciones (versión 02)

`fx.css` y `fx.js` suman la capa de animaciones: pantalla de carga, cursor propio, tarjetas con inclinación 3D y brillo, segunda foto al pasar el mouse, revelado al hacer scroll, marquesina de marcas, botones magnéticos, lupa en la foto del producto, "volar al carrito" y transiciones entre páginas. Se apagan solas si el celular tiene activado "reducir movimiento".

Para volver a la versión 01 (sin animaciones), está guardada en la rama `version-01`.
