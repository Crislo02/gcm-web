// =====================================================================
//  CONFIGURACIÓN DE LA TIENDA — lo único que hace falta tocar a mano
// =====================================================================
window.CONFIG = {
  nombre: "GCM Suplementos",

  // WhatsApp que recibe los pedidos. Formato internacional SIN +, espacios ni guiones.
  whatsapp: "5492646787970",
  instagram: "gcm.suplementos",
  email: "gcm.suplementossj@gmail.com",
  cuit: "20463323322",

  // Meta Pixel (el mismo que tenía Tiendanube). Vacío = sin pixel.
  metaPixel: "34712683025013334",

  // Local
  local: {
    direccion: "Benavidez y Río Gallegos, Chimbas, San Juan",
    mapa: "https://www.google.com/maps/search/?api=1&query=Benavidez+y+Rio+Gallegos+Chimbas+San+Juan",
    horario: "Lunes a viernes de 10 a 20 hs",
  },

  // Datos para transferir (se muestran al cliente después de enviar el pedido)
  transferencia: {
    titular: "Cristian Dario Lopez Gil",
    cvu: "0000003100002513008645",
    alias: "gcm.suplementos",
    banco: "Mercado Pago",
  },

  // Descuento pagando por transferencia o en efectivo (0.20 = 20%)
  descuentoTransferencia: 0.20,
  descuentoEfectivo: 0.20,
  // Cuotas sin interés que se muestran en cada producto
  cuotasSinInteres: 6,

  // Mensajes de la barra roja de arriba (rotan)
  anuncios: [
    "🎄 SUPER PROMO FIESTAS · Promos en creatinas hasta el 6 de enero",
    "🎁 Todas las tarjetas hasta 6 cuotas sin interés",
    "🚚 Envíos a todo el país · Felices Fiestas les desea GCM",
  ],

  // Carrusel principal: imagen de PC (1580x600) y de celular (1080x1350)
  slider: [
    { pc: "img/banners/slider-1-pc.webp", cel: "img/banners/slider-1-cel.webp", link: "productos/creatina-monohidrato-300-g-star-nutrition/" },
    { pc: "img/banners/slider-2-pc.webp", cel: "img/banners/slider-2-cel.webp", link: "productos/creatina-monohidrato-200-g-one-fit/" },
    { pc: "img/banners/slider-3-pc.webp", cel: "img/banners/slider-3-cel.webp", link: "productos/creatina-monohidrato-300-g-ena-sport/" },
  ],

  // Categorías, en el orden del menú. handle = la dirección (gcmsuplementos.com/<handle>/).
  // tile = la imagen de la sección "Categorías" del inicio; header = el banner arriba de la categoría.
  categorias: [
    { handle: "proteinas", nombre: "Proteínas", tile: "proteinas", header: "img/categorias/header-proteinas.webp" },
    { handle: "creatinas", nombre: "Creatinas", tile: "creatinas", header: "img/categorias/header-creatinas.webp" },
    { handle: "alimentos-y-snacks", nombre: "Colágenos", tile: "alimentos-y-snacks", header: "img/categorias/header-alimentos-y-snacks.webp" },
    { handle: "rendimiento-deportivo", nombre: "Omega 3", tile: "rendimiento-deportivo", header: "img/categorias/header-rendimiento-deportivo.webp" },
    { handle: "salud-y-bienestar", nombre: "Magnesios", tile: "salud-y-bienestar", header: "img/categorias/header-salud-y-bienestar.webp" },
    { handle: "vitaminas-y-minerales", nombre: "Vitaminas y minerales", tile: "vitaminas-y-minerales", header: "img/categorias/header-vitaminas-y-minerales.webp" },
    { handle: "pre-entrenos", nombre: "Pre Entrenos", tile: "pre-entrenos", header: "img/categorias/header-pre-entrenos.webp" },
    { handle: "accesorios", nombre: "Accesorios", tile: "accesorios" },
    { handle: "aminoacidos", nombre: "Aminoácidos" },
    { handle: "ganadores-de-masa", nombre: "Ganadores de masa" },
    { handle: "quemadores-de-grasa", nombre: "Quemadores de grasa" },
    { handle: "combos-tltfq", nombre: "Combos" },
  ],

  // Secciones del inicio
  destacados: [
    "creatina-monohidrato-200-g-one-fit",
    "proteina-whey-2-lb-907-g-one-fit",
    "shaker-ena-1of5n",
    "combo-definicion",
    "creatina-monohidrato-1kg-star-nutrition-zxy9d",
    "mutant-mass-15kg-yuo3g",
  ],
  productoPrincipal: "creatina-monohidrato-1kg-star-nutrition-zxy9d",
  // Ofertas: todos los combos de proteína + creatina
  ofertas: [
    "combo-definicion",
    "combo-one-fit-proteina-creatina-phu2m",
    "combo-star-nutrition-proteina-creatina-6ez6e",
    "combo-ena-sport-proteina-creatina-p4nzu",
    "combo-gold-nutrition-proteina-creatina-sqmnr",
    "combo-body-advance-proteina-creatina-1garx",
  ],
  marcas: ["img/marcas/marca-1.webp", "img/marcas/marca-2.webp", "img/marcas/marca-3.webp", "img/marcas/marca-4.webp", "img/marcas/marca-5.webp", "img/marcas/marca-6.webp"],
  promos: {
    titulo: "🎄 ¡Super Promo Fiestas!",
    banners: [
      { pc: "img/banners/promo-1-pc.webp", cel: "img/banners/promo-1-cel.webp", link: "productos/creatina-monohidrato-300-g-star-nutrition/" },
      { pc: "img/banners/promo-2-pc.webp", cel: "img/banners/promo-2-cel.webp", link: "productos/creatina-monohidrato-200-g-one-fit/" },
      { pc: "img/banners/promo-3-pc.webp", cel: "img/banners/promo-3-cel.webp", link: "productos/creatina-monohidrato-300-g-ena-sport/" },
    ],
  },

  // URL de la app de gestión (Apps Script, termina en /exec) para leer stock y precios
  // y mandarle cada pedido. Vacío = la web usa solo lo que dice productos.js.
  urlApp: "",
};
