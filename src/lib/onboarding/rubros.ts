import { FontFamily, PalettePreset, Rubro } from "@prisma/client";

export interface RubroSeedVariant {
  skuPrefix: string;
  name: string;
  priceMx: string;
  priceVe: string;
  stock: number;
  attributes: Record<string, string>;
}

export interface RubroSeedProduct {
  categorySlug: string;
  name: string;
  slug: string;
  description: string;
  isFeatured: boolean;
  variants: RubroSeedVariant[];
}

export interface RubroSeedDefinition {
  rubro: Rubro;
  label: string;
  description: string;
  theme: {
    palettePreset: PalettePreset;
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    backgroundColor: string;
    textColor: string;
    fontFamily: FontFamily;
    heroTitle: string;
    heroSubtitle: string;
    heroCtaText: string;
  };
  categories: Array<{ name: string; slug: string; sortOrder: number }>;
  products: RubroSeedProduct[];
}

export const RUBRO_SEEDS: Record<Rubro, RubroSeedDefinition> = {
  TIENDA_GENERAL: {
    rubro: "TIENDA_GENERAL",
    label: "Tienda General / Abastos",
    description: "Categorías de despensa, snacks, bebidas y productos de uso diario.",
    theme: {
      palettePreset: "TUNA_FRESH",
      primaryColor: "#0F766E",
      secondaryColor: "#115E59",
      accentColor: "#F59E0B",
      backgroundColor: "#FFFFFF",
      textColor: "#0F172A",
      fontFamily: "INTER",
      heroTitle: "Todo lo que necesitas, directo a tu puerta",
      heroSubtitle: "Arma tu pedido en minutos y confírmalo rápido por WhatsApp.",
      heroCtaText: "Explorar catálogo",
    },
    categories: [
      { name: "Snacks y Dulces", slug: "snacks-dulces", sortOrder: 1 },
      { name: "Bebidas", slug: "bebidas", sortOrder: 2 },
      { name: "Despensa", slug: "despensa", sortOrder: 3 },
    ],
    products: [
      {
        categorySlug: "snacks-dulces",
        name: "Chupeta Fresa Clásica",
        slug: "chupeta-fresa-clasica",
        description: "Caramelo macizo sabor fresa ideal para llevar.",
        isFeatured: true,
        variants: [
          {
            skuPrefix: "CHUP-FRE",
            name: "Unidad",
            priceMx: "10.00",
            priceVe: "0.50",
            stock: 50,
            attributes: { sabor: "Fresa" },
          },
        ],
      },
      {
        categorySlug: "bebidas",
        name: "Refresco 2L",
        slug: "refresco-2l",
        description: "Bebida gaseosa familiar bien fría.",
        isFeatured: true,
        variants: [
          {
            skuPrefix: "REF-2L",
            name: "Botella 2L",
            priceMx: "42.00",
            priceVe: "2.20",
            stock: 24,
            attributes: { tamano: "2 Litros" },
          },
        ],
      },
      {
        categorySlug: "despensa",
        name: "Harina de Maíz 1kg",
        slug: "harina-maiz-1kg",
        description: "Empaque de 1 kilogramo para tus preparaciones diarias.",
        isFeatured: false,
        variants: [
          {
            skuPrefix: "HAR-1KG",
            name: "Bolsa 1kg",
            priceMx: "28.00",
            priceVe: "1.45",
            stock: 40,
            attributes: { peso: "1 kg" },
          },
        ],
      },
    ],
  },
  REPOSTERIA: {
    rubro: "REPOSTERIA",
    label: "Repostería y Tortas",
    description: "Tortas, cupcakes, galletas y pedidos personalizados por porciones.",
    theme: {
      palettePreset: "WARM_BAKERY",
      primaryColor: "#9D174D",
      secondaryColor: "#831843",
      accentColor: "#F59E0B",
      backgroundColor: "#FFFBF7",
      textColor: "#1F2937",
      fontFamily: "PLAYFAIR_DISPLAY",
      heroTitle: "Horneado artesanal para tus momentos especiales",
      heroSubtitle: "Elige tus postres favoritos, personaliza tu pedido y coordina por WhatsApp.",
      heroCtaText: "Ver menú dulce",
    },
    categories: [
      { name: "Tortas y Pasteles", slug: "tortas-pasteles", sortOrder: 1 },
      { name: "Cupcakes y Postres", slug: "cupcakes-postres", sortOrder: 2 },
      { name: "Cajas de Regalo", slug: "cajas-regalo", sortOrder: 3 },
    ],
    products: [
      {
        categorySlug: "tortas-pasteles",
        name: "Torta Tres Leches Artesanal",
        slug: "torta-tres-leches-artesanal",
        description: "Bizcocho esponjoso bañado en mezcla de tres leches y merengue suave.",
        isFeatured: true,
        variants: [
          {
            skuPrefix: "TRES-MED",
            name: "Mediana (8-10 porciones)",
            priceMx: "380.00",
            priceVe: "18.00",
            stock: 8,
            attributes: { porciones: "8-10", sabor: "Vainilla" },
          },
          {
            skuPrefix: "TRES-GRA",
            name: "Grande (16-20 porciones)",
            priceMx: "640.00",
            priceVe: "30.00",
            stock: 5,
            attributes: { porciones: "16-20", sabor: "Vainilla" },
          },
        ],
      },
      {
        categorySlug: "cupcakes-postres",
        name: "Caja de 6 Cupcakes Surtidos",
        slug: "caja-6-cupcakes-surtidos",
        description: "Chocolate, vainilla y red velvet con frosting de queso crema.",
        isFeatured: true,
        variants: [
          {
            skuPrefix: "CUP-6",
            name: "Caja x6",
            priceMx: "220.00",
            priceVe: "10.00",
            stock: 15,
            attributes: { cantidad: "6 unidades" },
          },
        ],
      },
    ],
  },
  ROPA_MODA: {
    rubro: "ROPA_MODA",
    label: "Ropa y Moda",
    description: "Prendas con variantes de talla y color listas para vender.",
    theme: {
      palettePreset: "MINIMAL_NOIR",
      primaryColor: "#18181B",
      secondaryColor: "#27272A",
      accentColor: "#E11D48",
      backgroundColor: "#FFFFFF",
      textColor: "#09090B",
      fontFamily: "PLUS_JAKARTA_SANS",
      heroTitle: "Nueva colección disponible",
      heroSubtitle: "Selecciona tu talla y color favorito y confirma disponibilidad al instante.",
      heroCtaText: "Ver colección",
    },
    categories: [
      { name: "Camisas y Franelas", slug: "camisas-franelas", sortOrder: 1 },
      { name: "Pantalones", slug: "pantalones", sortOrder: 2 },
      { name: "Accesorios", slug: "accesorios", sortOrder: 3 },
    ],
    products: [
      {
        categorySlug: "camisas-franelas",
        name: "Franela Básica Algodón",
        slug: "franela-basica-algodon",
        description: "100% algodón peinado, corte cómodo unisex.",
        isFeatured: true,
        variants: [
          {
            skuPrefix: "FRAN-NG-M",
            name: "Negro / Talla M",
            priceMx: "240.00",
            priceVe: "12.00",
            stock: 12,
            attributes: { talla: "M", color: "Negro" },
          },
          {
            skuPrefix: "FRAN-BL-L",
            name: "Blanco / Talla L",
            priceMx: "240.00",
            priceVe: "12.00",
            stock: 10,
            attributes: { talla: "L", color: "Blanco" },
          },
        ],
      },
    ],
  },
  DESDE_CERO: {
    rubro: "DESDE_CERO",
    label: "Empezar desde cero",
    description: "Sin categorías ni productos predefinidos. Configura todo a tu medida.",
    theme: {
      palettePreset: "OCEAN_MARKET",
      primaryColor: "#0369A1",
      secondaryColor: "#075985",
      accentColor: "#F97316",
      backgroundColor: "#FFFFFF",
      textColor: "#0F172A",
      fontFamily: "INTER",
      heroTitle: "Bienvenido a nuestra tienda",
      heroSubtitle: "Explora nuestros productos y haz tu pedido fácil por WhatsApp.",
      heroCtaText: "Ver catálogo",
    },
    categories: [],
    products: [],
  },
};
