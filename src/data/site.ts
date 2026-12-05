export const navItems = [
  { href: "/", label: "Home" },
  { href: "/games", label: "Games" },
  { href: "/tools", label: "Tools" },
  { href: "/company", label: "About" },
];

export const games = [
  {
    id: "cloaked-protocol",
    title: "Cloaked Protocol",
    genre: "Stealth action thriller",
    featuredOnHome: true,
    status: "In Development",
    platforms: "PC / Steam",
    summary:
      "A third-person stealth action thriller set in a retro-futurist world of espionage, infiltration, and high-pressure missions.",
    image: "/assets/images/CloakedprotocolPromoImage2.jpg",
    logo: "/assets/images/CloakedProtocol_Logo.png",
    video: "/assets/videos/fog.webm",
    primaryCta: {
      href: "https://store.steampowered.com/app/2738700/Cloaked_Protocol_Stealth_Action_Thriller/",
      label: "Wishlist on Steam",
    },
    secondaryCta: {
      href: "/newsletter",
      label: "Get updates",
    },
  },
  {
    id: "augment-protocol",
    title: "Augment Protocol",
    genre: "Third-person action",
    featuredOnHome: true,
    status: "In Development",
    platforms: "PC / Steam",
    summary:
      "A fast third-person action game set in the same universe as Cloaked Protocol, with a stronger focus on combat and replayability.",
    image: "/assets/images/ProjectAugment_NoTitle.jpg",
    logo: "/assets/images/store_capsule_main2.png",
    video: "/assets/videos/hellsmoke.webm",
    primaryCta: {
      href: "https://store.steampowered.com/app/4231220/Augment_Protocol/",
      label: "Wishlist on Steam",
    },
    secondaryCta: {
      href: "/newsletter",
      label: "Get updates",
    },
  },
];

export const featuredGames = games.filter((game) => game.featuredOnHome);
