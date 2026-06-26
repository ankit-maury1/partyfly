// Static service data matching the IService schema from models/Service.ts
// This is used for client-side rendering before the DB is connected.

export interface ServiceData {
    _id: string;
    title: string;
    slug: string;
    description: string;
    category: string;
    priceActual: number;
    priceDiscounted: number;
    location: string;
    duration: string;
    imageUrl: string;
    features: string[];
    isActive: boolean;
    isFeatured: boolean;
    rating: number;
    reviewCount: number;
    createdBy: string;
    updatedBy: string | null;
    createdAt: string;
    updatedAt: string;
    theme: string;
    pageViews: number;
}

export const services: ServiceData[] = [
    {
        _id: "svc_001",
        title: "Royal Birthday Bash",
        slug: "royal-birthday-bash",
        description:
            "A premium birthday celebration package with luxurious balloon arches, LED lighting, themed backdrops, and an unforgettable party atmosphere for all ages.",
        category: "Birthday",
        priceActual: 15000,
        priceDiscounted: 11999,
        location: "Kolkata",
        duration: "4-5 hours",
        imageUrl:
            "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=800&auto=format&fit=crop&q=80",
        features: [
            "Premium Balloon Arch",
            "LED Neon Signage",
            "Themed Backdrop",
            "Table Centerpieces",
            "Welcome Board",
        ],
        isActive: true,
        isFeatured: true,
        rating: 4.9,
        reviewCount: 47,
        createdBy: "admin",
        updatedBy: null,
        createdAt: "2026-01-15T10:00:00Z",
        updatedAt: "2026-01-15T10:00:00Z",
        theme: "",
        pageViews: 0
    },
    {
        _id: "svc_002",
        title: "Dreamy Anniversary Setup",
        slug: "dreamy-anniversary-setup",
        description:
            "Celebrate your love story with an elegant anniversary decoration featuring cascading florals, fairy lights, romantic candle pathways, and a stunning photo corner.",
        category: "Anniversary",
        priceActual: 20000,
        priceDiscounted: 16499,
        location: "Kolkata",
        duration: "5-6 hours",
        imageUrl:
            "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=800&auto=format&fit=crop&q=80",
        features: [
            "Floral Cascade Wall",
            "Fairy Light Canopy",
            "Candle Pathway",
            "Photo Corner",
            "Couple Name Board",
            "Table Setting for 2",
        ],
        isActive: true,
        isFeatured: true,
        rating: 4.8,
        reviewCount: 32,
        createdBy: "admin",
        updatedBy: null,
        createdAt: "2026-02-01T10:00:00Z",
        updatedAt: "2026-02-01T10:00:00Z",
        theme: "",
        pageViews: 0
    },
    {
        _id: "svc_003",
        title: "Kids Carnival Party",
        slug: "kids-carnival-party",
        description:
            "A vibrant and colorful carnival-themed party for kids with bouncy decorations, character cutouts, candy station setup, and fun activity corners.",
        category: "Kids Party",
        priceActual: 12000,
        priceDiscounted: 8999,
        location: "Kolkata",
        duration: "3-4 hours",
        imageUrl:
            "https://images.unsplash.com/photo-1602631985686-1bb0e6a8696e?w=800&auto=format&fit=crop&q=80",
        features: [
            "Cartoon Character Cutouts",
            "Candy Station Decor",
            "Balloon Bouquets",
            "Activity Corner Setup",
            "Theme-based Cake Table",
        ],
        isActive: true,
        isFeatured: false,
        rating: 4.7,
        reviewCount: 28,
        createdBy: "admin",
        updatedBy: null,
        createdAt: "2026-02-10T10:00:00Z",
        updatedAt: "2026-02-10T10:00:00Z",
        theme: "carnival",
        pageViews: 0
    },
    {
        _id: "svc_004",
        title: "Elegant Ring Ceremony",
        slug: "elegant-ring-ceremony",
        description:
            "Make your engagement unforgettable with a sophisticated ring ceremony setup including a grand floral stage, draped backdrop, and premium lighting effects.",
        category: "Engagement",
        priceActual: 25000,
        priceDiscounted: 19999,
        location: "Kolkata",
        duration: "6-7 hours",
        imageUrl:
            "https://images.unsplash.com/photo-1519741497674-611481863552?w=800&auto=format&fit=crop&q=80",
        features: [
            "Grand Floral Stage",
            "Draped Backdrop",
            "Ring Platter Decor",
            "LED Uplighting",
            "Welcome Arch",
            "Guest Seating Decor",
        ],
        isActive: true,
        isFeatured: true,
        rating: 5.0,
        reviewCount: 19,
        createdBy: "admin",
        updatedBy: null,
        createdAt: "2026-03-05T10:00:00Z",
        updatedAt: "2026-03-05T10:00:00Z",
        theme: "",
        pageViews: 0
    },
    {
        _id: "svc_005",
        title: "Baby Shower Bliss",
        slug: "baby-shower-bliss",
        description:
            "A tender and joyful baby shower decoration with pastel themes, cloud & star installations, adorable props, and a personalized mommy-to-be corner.",
        category: "Baby Shower",
        priceActual: 14000,
        priceDiscounted: 10999,
        location: "Kolkata",
        duration: "3-4 hours",
        imageUrl:
            "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&auto=format&fit=crop&q=80",
        features: [
            "Pastel Balloon Wall",
            "Cloud & Star Hangings",
            "Mommy-to-be Sash & Throne",
            "Diaper Cake Display",
            "Photo Booth Props",
        ],
        isActive: true,
        isFeatured: false,
        rating: 4.9,
        reviewCount: 22,
        createdBy: "admin",
        updatedBy: null,
        createdAt: "2026-03-20T10:00:00Z",
        updatedAt: "2026-03-20T10:00:00Z",
        theme: "",
        pageViews: 0
    },
    {
        _id: "svc_006",
        title: "Haldi & Mehndi Fiesta",
        slug: "haldi-mehndi-fiesta",
        description:
            "Bring the festive wedding spirit alive with a vibrant Haldi-Mehndi setup featuring marigold walls, colourful drapes, traditional urlis, and a photogenic seating area.",
        category: "Wedding",
        priceActual: 22000,
        priceDiscounted: 17999,
        location: "Kolkata",
        duration: "5-6 hours",
        imageUrl:
            "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=800&auto=format&fit=crop&q=80",
        features: [
            "Marigold Flower Wall",
            "Colourful Drape Canopy",
            "Traditional Urli Setup",
            "Photogenic Swing Seat",
            "Rangoli Entrance Decor",
            "Haldi Thali Setup",
        ],
        isActive: true,
        isFeatured: true,
        rating: 4.8,
        reviewCount: 35,
        createdBy: "admin",
        updatedBy: null,
        createdAt: "2026-04-01T10:00:00Z",
        updatedAt: "2026-04-01T10:00:00Z",
        theme: "",
        pageViews: 0
    },
    {
        _id: "svc_007",
        title: "Starry Night Proposal",
        slug: "starry-night-proposal",
        description:
            "Create a magical proposal moment under a canopy of fairy lights and stars. Includes a personalized love message display, rose petal pathway, and romantic music setup.",
        category: "Engagement",
        priceActual: 18000,
        priceDiscounted: 13999,
        location: "Kolkata",
        duration: "3-4 hours",
        imageUrl:
            "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=800&auto=format&fit=crop&q=80",
        features: [
            "Fairy Light Canopy",
            "Rose Petal Pathway",
            "Love Message Display",
            "Romantic Music Setup",
            "Photography Corner",
        ],
        isActive: true,
        isFeatured: false,
        rating: 5.0,
        reviewCount: 14,
        createdBy: "admin",
        updatedBy: null,
        createdAt: "2026-04-15T10:00:00Z",
        updatedAt: "2026-04-15T10:00:00Z",
        theme: "",
        pageViews: 0
    },
    {
        _id: "svc_008",
        title: "Grand Reception Gala",
        slug: "grand-reception-gala",
        description:
            "A show-stopping wedding reception decoration with crystal chandeliers, luxury floral arrangements, grand entrance arch, and premium stage setup for the perfect celebration.",
        category: "Wedding",
        priceActual: 35000,
        priceDiscounted: 28999,
        location: "Kolkata",
        duration: "8-10 hours",
        imageUrl:
            "https://images.unsplash.com/photo-1478146059778-26028b07395a?w=800&auto=format&fit=crop&q=80",
        features: [
            "Crystal Chandelier Setup",
            "Luxury Floral Arrangements",
            "Grand Entrance Arch",
            "Premium Stage Decor",
            "Guest Table Centerpieces",
            "LED Dance Floor Lighting",
            "Welcome Drink Station",
        ],
        isActive: true,
        isFeatured: true,
        rating: 4.9,
        reviewCount: 41,
        createdBy: "admin",
        updatedBy: null,
        createdAt: "2026-05-01T10:00:00Z",
        updatedAt: "2026-05-01T10:00:00Z",
        theme: "",
        pageViews: 0
    },
];
