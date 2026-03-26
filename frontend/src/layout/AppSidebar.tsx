// components/AppSidebar.tsx
"use client";
import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import {
  BoxCubeIcon,
  CalenderIcon,
  ChevronDownIcon,
  GridIcon,
  HorizontaLDots,
  ListIcon,
  PageIcon,
  PieChartIcon,
  PlugInIcon,
  TableIcon,
  UserCircleIcon,
} from "../icons/index";
import { 
  Home, 
  Calendar, 
  Tag, 
  Folder, 
  Users, 
  ChartArea, 
  LucideBookHeart, 
  MessageCircle, 
  Bookmark,
  Shield,
  Settings,
  LogOut,
  ActivityIcon,
  Terminal,
  ArchiveIcon,
  XCircle
} from 'lucide-react';
import SidebarWidget from "./SidebarWidget";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
  adminOnly?: boolean; // ✅ true = visible seulement pour ADMIN
};

// ✅ Configuration des items de navigation 
const navItems: NavItem[] = [
  // {
  //   icon: <GridIcon />,
  //   name: "Dashboard",
  //   adminOnly: false, // Tous les rôles
  //   subItems: [{ name: "Ecommerce", path: "/ecommerce", pro: false }],
  // },
  {
    icon: <Home className="w-5 h-5" />,
    name: "Home",
    path: "/home",
    adminOnly: false, // Tous les rôles
  },
  // {
  //   icon: <LucideBookHeart className="w-5 h-5" />,
  //   name: "Like",
  //   path: "/liked",
  //   adminOnly: false, // Tous les rôles
  // },
  // {
  //   icon: <MessageCircle className="w-5 h-5" />,
  //   name: "Commented",
  //   path: "/commented",
  //   adminOnly: false, // Tous les rôles
  // },
  // {
  //   icon: <Bookmark className="w-5 h-5" />,
  //   name: "Bookmarked",
  //   path: "/bookmarked",
  //   adminOnly: false, // Tous les rôles
  // },
  {
    name: "Activities",
    icon: <ActivityIcon />,
    adminOnly: false, // ✅ ADMIN uniquement
    subItems: [
      { name: "Likes", path: "/liked", pro: false },
      { name: "Comments", path: "/commented", pro: false },
      { name: "Bookmarks", path: "/bookmarked", pro: false },
    ],
  },
  {
    icon: <UserCircleIcon />,
    name: "User Profile",
    path: "/profile",
    adminOnly: false, // Tous les rôles
  },
  {
    icon: <Tag className="w-5 h-5" />,
    name: "Tags",
    path: "/tags",
    adminOnly: true, // ✅ ADMIN uniquement
  },
  {
    icon: <Folder className="w-5 h-5" />,
    name: "Categories",
    path: "/categories",
    adminOnly: true, // ✅ ADMIN uniquement
  },
  {
    icon: <Users className="w-5 h-5" />,
    name: "Users",
    path: "/users",
    adminOnly: true, // ✅ ADMIN uniquement
  },
  {
    name: "Rejected",
    icon: <XCircle />,
    adminOnly: true, // ✅ ADMIN uniquement
    subItems: [
      { name: "Duplicated", path: "/rejected/duplicated", pro: false },
      { name: "Moderation", path: "/rejected/moderation", pro: false },
    ],
  },
  {
    icon: <ChartArea className="w-5 h-5" />,
    name: "Statistics",
    path: "/statistics",
    adminOnly: true, // ✅ ADMIN uniquement
  },
  {
    icon: <CalenderIcon />,
    name: "Calendar",
    path: "/calendar",
    adminOnly: false, // Tous les rôles
  },
  {
    icon: <Settings className="w-5 h-5" />,
    name: "Settings",
    path: "/settings",
    adminOnly: false, // ✅ ADMIN uniquement
  },
  // {
  //   name: "Forms",
  //   icon: <ListIcon />,
  //   adminOnly: true, // ✅ ADMIN uniquement
  //   subItems: [{ name: "Form Elements", path: "/form-elements", pro: false }],
  // },
  // {
  //   name: "Tables",
  //   icon: <TableIcon />,
  //   adminOnly: true, // ✅ ADMIN uniquement
  //   subItems: [{ name: "Basic Tables", path: "/basic-tables", pro: false }],
  // },
  // {
  //   name: "Pages",
  //   icon: <PageIcon />,
  //   adminOnly: true, // ✅ ADMIN uniquement
  //   subItems: [
  //     { name: "Blank Page", path: "/blank", pro: false },
  //     { name: "404 Error", path: "/error-404", pro: false },
  //   ],
  // },
];

const othersItems: NavItem[] = [
  // {
  //   icon: <PieChartIcon />,
  //   name: "Charts",
  //   adminOnly: true, // ✅ ADMIN uniquement
  //   subItems: [
  //     { name: "Line Chart", path: "/line-chart", pro: false },
  //     { name: "Bar Chart", path: "/bar-chart", pro: false },
  //   ],
  // },
  // {
  //   icon: <BoxCubeIcon />,
  //   name: "UI Elements",
  //   adminOnly: true, // ✅ ADMIN uniquement
  //   subItems: [
  //     { name: "Alerts", path: "/alerts", pro: false },
  //     { name: "Avatar", path: "/avatars", pro: false },
  //     { name: "Badge", path: "/badge", pro: false },
  //     { name: "Buttons", path: "/buttons", pro: false },
  //     { name: "Images", path: "/images", pro: false },
  //     { name: "Videos", path: "/videos", pro: false },
  //   ],
  // },
  // {
  //   icon: <PlugInIcon />,
  //   name: "Authentication",
  //   adminOnly: false, // Tous les rôles
  //   subItems: [
  //     { name: "Sign In", path: "/signin", pro: false },
  //     { name: "Sign Up", path: "/signup", pro: false },
  //   ],
  // },
];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();
  
  // ✅ État pour stocker le rôle
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);

  // ✅ Récupérer le rôle depuis le token
  useEffect(() => {
    const checkUserRole = () => {
      try {
        const token = localStorage.getItem('auth_token');
        if (token) {
          const payload = JSON.parse(atob(token.split('.')[1]));
          console.log('👤 Rôle utilisateur:', payload.role);
          setIsAdmin(payload.role === 'ADMIN');
        } else {
          setIsAdmin(false);
        }
      } catch (error) {
        console.error('❌ Erreur de décodage du token:', error);
        setIsAdmin(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkUserRole();
    
    // Écouter les changements de token
    const handleStorageChange = () => {
      checkUserRole();
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // ✅ Filtrer les items selon le rôle
  const filterItemsByRole = useCallback((items: NavItem[]) => {
    if (isLoading) return [];
    
    return items.filter(item => {
      // Si adminOnly = true, seulement les admins voient l'item
      // Si adminOnly = false, tout le monde voit l'item
      return !item.adminOnly || isAdmin;
    });
  }, [isAdmin, isLoading]);

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: "main" | "others";
    index: number;
  } | null>(null);
  
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const isActive = useCallback((path: string) => path === pathname, [pathname]);

  // ✅ Gérer l'ouverture des sous-menus
  useEffect(() => {
    let submenuMatched = false;
    
    const checkActiveSubmenu = (items: NavItem[], type: "main" | "others") => {
      items.forEach((nav, index) => {
        if (nav.subItems) {
          nav.subItems.forEach((subItem) => {
            if (isActive(subItem.path)) {
              setOpenSubmenu({ type, index });
              submenuMatched = true;
            }
          });
        }
      });
    };

    const filteredMainItems = filterItemsByRole(navItems);
    const filteredOthersItems = filterItemsByRole(othersItems);

    checkActiveSubmenu(filteredMainItems, "main");
    checkActiveSubmenu(filteredOthersItems, "others");

    if (!submenuMatched) {
      setOpenSubmenu(null);
    }
  }, [pathname, isActive, filterItemsByRole]);

  // ✅ Mettre à jour la hauteur des sous-menus
  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: "main" | "others") => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (
        prevOpenSubmenu &&
        prevOpenSubmenu.type === menuType &&
        prevOpenSubmenu.index === index
      ) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  // ✅ Rendu des items de menu
  const renderMenuItems = (
    items: NavItem[],
    menuType: "main" | "others"
  ) => {
    const filteredItems = filterItemsByRole(items);
    
    if (filteredItems.length === 0) {
      return (
        <div className="text-center text-gray-500 dark:text-gray-400 py-4 text-sm">
          Aucun élément disponible
        </div>
      );
    }

    return (
      <ul className="flex flex-col gap-4">
        {filteredItems.map((nav, index) => (
          <li key={nav.name}>
            {nav.subItems ? (
              <button
                onClick={() => handleSubmenuToggle(index, menuType)}
                className={`menu-item group ${
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? "menu-item-active"
                    : "menu-item-inactive"
                } cursor-pointer ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "lg:justify-start"
                }`}
              >
                <span
                  className={`${
                    openSubmenu?.type === menuType && openSubmenu?.index === index
                      ? "menu-item-icon-active"
                      : "menu-item-icon-inactive"
                  }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className="menu-item-text">{nav.name}</span>
                )}
                {(isExpanded || isHovered || isMobileOpen) && (
                  <ChevronDownIcon
                    className={`ml-auto w-5 h-5 transition-transform duration-200 ${
                      openSubmenu?.type === menuType && openSubmenu?.index === index
                        ? "rotate-180 text-brand-500"
                        : ""
                    }`}
                  />
                )}
              </button>
            ) : (
              nav.path && (
                <Link
                  href={nav.path}
                  className={`menu-item group ${
                    isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                  }`}
                >
                  <span
                    className={`${
                      isActive(nav.path)
                        ? "menu-item-icon-active"
                        : "menu-item-icon-inactive"
                    }`}
                  >
                    {nav.icon}
                  </span>
                  {(isExpanded || isHovered || isMobileOpen) && (
                    <span className="menu-item-text">{nav.name}</span>
                  )}
                </Link>
              )
            )}
            
            {/* Sous-menus */}
            {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
              <div
                ref={(el) => {
                  subMenuRefs.current[`${menuType}-${index}`] = el;
                }}
                className="overflow-hidden transition-all duration-300"
                style={{
                  height:
                    openSubmenu?.type === menuType && openSubmenu?.index === index
                      ? `${subMenuHeight[`${menuType}-${index}`]}px`
                      : "0px",
                }}
              >
                <ul className="mt-2 space-y-1 ml-9">
                  {nav.subItems.map((subItem) => (
                    <li key={subItem.name}>
                      <Link
                        href={subItem.path}
                        className={`menu-dropdown-item ${
                          isActive(subItem.path)
                            ? "menu-dropdown-item-active"
                            : "menu-dropdown-item-inactive"
                        }`}
                      >
                        {subItem.name}
                        <span className="flex items-center gap-1 ml-auto">
                          {subItem.new && (
                            <span
                              className={`ml-auto ${
                                isActive(subItem.path)
                                  ? "menu-dropdown-badge-active"
                                  : "menu-dropdown-badge-inactive"
                              } menu-dropdown-badge`}
                            >
                              new
                            </span>
                          )}
                          {subItem.pro && (
                            <span
                              className={`ml-auto ${
                                isActive(subItem.path)
                                  ? "menu-dropdown-badge-active"
                                  : "menu-dropdown-badge-inactive"
                              } menu-dropdown-badge`}
                            >
                              pro
                            </span>
                          )}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        ))}
      </ul>
    );
  };
  // ✅ Squelette de chargement
  if (isLoading) {
    return (
      <aside className="fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 h-screen border-r border-gray-200 dark:border-gray-800 w-[290px]">
        <div className="py-8">
          <div className="w-[150px] h-10 bg-gray-200 dark:bg-gray-800 animate-pulse rounded" />
        </div>
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-10 bg-gray-200 dark:bg-gray-800 animate-pulse rounded" />
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200 
        ${
          isExpanded || isMobileOpen
            ? "w-[290px]"
            : isHovered
            ? "w-[290px]"
            : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Logo */}
      <div
        className={`py-8 flex ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
        }`}
      >
        <Link href="/home">
          {isExpanded || isHovered || isMobileOpen ? (
            <>
              <Image
                className="dark:hidden"
                src="/images/logo/logo.svg"
                alt="Logo"
                width={150}
                height={40}
              />
              <Image
                className="hidden dark:block"
                src="/images/logo/logo-dark.svg"
                alt="Logo"
                width={150}
                height={40}
              />
            </>
          ) : (
            <Image
              src="/images/logo/logo-icon.svg"
              alt="Logo"
              width={32}
              height={32}
            />
          )}
        </Link>
      </div>

  

      {/* Navigation */}
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar flex-1">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            {/* Menu principal */}
            <div>
              <h2
                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  "Menu"
                ) : (
                  <HorizontaLDots />
                )}
              </h2>
              {renderMenuItems(navItems, "main")}
            </div>

            {/* Autres menus */}
            <div className="">
              <h2
                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  "Others"
                ) : (
                  <HorizontaLDots />
                )}
              </h2>
              {renderMenuItems(othersItems, "others")}
            </div>
          </div>
        </nav>

        {/* Widget pour ADMIN uniquement */}
        {/* {(isExpanded || isHovered || isMobileOpen) && isAdmin && (
          <SidebarWidget />
        )} */}
      </div>

      {/* Bouton de déconnexion */}
      {/* {(isExpanded || isHovered || isMobileOpen) && (
        <div className="pb-6">
          <button
            onClick={() => {
              localStorage.removeItem('auth_token');
              window.location.href = '/login';
            }}
            className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            <LogOut size={20} />
            <span className="font-medium">Déconnexion</span>
          </button>
        </div>
      )} */}
    </aside>
  );
};

export default AppSidebar;