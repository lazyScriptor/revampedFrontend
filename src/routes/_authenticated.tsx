import { SupportBar } from "@/features/super-admin/components/SupportBar";
import React, { useState } from "react";
import { Icon } from "@/components/ui/pictures";
import GppMaybeOutlinedIcon from "@mui/icons-material/GppMaybeOutlined";
import PhoneInTalkOutlinedIcon from "@mui/icons-material/PhoneInTalkOutlined";
import GridOnIcon from "@mui/icons-material/GridOn";
import { createRoute, Outlet, redirect, Link, useNavigate, useLocation } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";
import { preloadSecondaryPages } from "@/app/lazyPages";
import { warmGee } from "@/features/gee/Gee";
import { useGeeOn } from "@/features/gee/useGee";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { useTranslation } from "react-i18next";

// MUI Imports
import { styled, useTheme, Theme, CSSObject } from "@mui/material/styles";
import {
  Box,
  Drawer as MuiDrawer,
  AppBar as MuiAppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  useMediaQuery,
  Avatar,
  Badge,
  Tooltip,
  Collapse,
  Button,
} from "@mui/material";

// MUI Icons
import MenuIcon from "@mui/icons-material/Menu";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import DashboardIcon from "@mui/icons-material/Dashboard";
import InventoryIcon from "@mui/icons-material/Inventory2";
import PeopleIcon from "@mui/icons-material/Group";
import ReceiptIcon from "@mui/icons-material/ReceiptLong";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import StorageIcon from "@mui/icons-material/Storage";
import LogoutIcon from "@mui/icons-material/Logout";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import BadgeIcon from "@mui/icons-material/Badge";
import ConstructionIcon from "@mui/icons-material/Construction";
import CategoryIcon from "@mui/icons-material/Category";
import HandymanIcon from "@mui/icons-material/Handyman";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import AssessmentIcon from "@mui/icons-material/Assessment";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import PhoneAndroidOutlinedIcon from "@mui/icons-material/PhoneAndroidOutlined";
import SecurityIcon from "@mui/icons-material/Security";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord"; // Fallback bullet
import DashboardCustomizeIcon from "@mui/icons-material/DashboardCustomize";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import PlaylistAddCheckIcon from "@mui/icons-material/PlaylistAddCheck";
import FolderZipIcon from "@mui/icons-material/FolderZip";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import { LookArea, OriginalArea } from "@/features/season/LookArea";
import { LookSwitch } from "@/features/season/LookSwitch";
import { SeasonPart } from "@/features/season/SeasonPart";
import { useLook } from "@/features/season/useLook";
import { useSeason } from "@/features/season/useSeason";
import HistoryIcon from "@mui/icons-material/History";
import { NotificationBellSafe } from "@/components/notifications/NotificationBellSafe";
import { SinhalaTypingToggle } from "@/components/ui/SinhalaTypingToggle";
import { AppBarUserMenu } from "@/components/profile/AppBarUserMenu";
import PaidIcon from "@mui/icons-material/Paid";
import MoneyOffIcon from "@mui/icons-material/MoneyOff";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import PieChartIcon from "@mui/icons-material/PieChart";
import PrintIcon from "@mui/icons-material/Print";
import { LockerOpeningPrompt } from "@/features/locker/components/LockerOpeningPrompt";
import { PlanSync, useLockedScreens, useMenuPlanChecker } from "@/features/plan/usePlan";
import { LockedMenu } from "@/features/locked/LockedMenu";
import { AskButton } from "@/features/ask/AskButton";
import { LearnButton } from "@/features/learn/LearnButton";
import { PaymentNotice } from "@/features/plan/PaymentNotice";
import { ForcePasswordChange } from "@/features/auth/ForcePasswordChange";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import { canOpenStock } from "@/features/retail/stockAccess";
import PostAddIcon from "@mui/icons-material/PostAdd";
import NotificationsOutlinedIcon from "@mui/icons-material/NotificationsOutlined";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";
import StarOutlineIcon from "@mui/icons-material/StarsOutlined";
import { useActivityNotCheckedCount } from "@/features/activity/hooks/useActivityHooks";
import { isNativePhoneApp } from "@/features/phone-assistant/lib/nativeBridge";
import { PHONE_BAR_HEIGHT, PhoneAppBar } from "@/features/phone-assistant/components/PhoneAppBar";
import { getDeviceId } from "@/features/signatures/lib/deviceId";
import { PairedSignatureWatcher } from "@/features/signatures/components/PairedSignatureWatcher";
import { IncomingCallToast } from "@/features/phone-assistant/components/IncomingCallToast";
import { OverlayProvider } from "@/components/overlay";
import { CommandBarHost } from "@/components/command/CommandBarHost";
import { BillPrintHost } from "@/features/invoices/billPrint/BillPrintHost";
import { RetailTopBar } from "@/features/retail/RetailTopBar";

const drawerWidth = 260;

// --- MUI Styled Mixins for the Mini Variant Transitions ---
const openedMixin = (theme: Theme): CSSObject => ({
  width: drawerWidth,
  transition: theme.transitions.create("width", {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.enteringScreen,
  }),
  overflowX: "hidden",
});

const closedMixin = (theme: Theme): CSSObject => ({
  transition: theme.transitions.create("width", {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  overflowX: "hidden",
  width: `calc(${theme.spacing(7)} + 1px)`,
  [theme.breakpoints.up("sm")]: {
    width: `calc(${theme.spacing(8)} + 1px)`,
  },
});

// --- Styled Components ---
const DrawerHeader = styled("div")(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: theme.spacing(0, 2),
  borderBottom: `1px solid ${theme.palette.divider}`,
  ...theme.mixins.toolbar,
}));

const Drawer = styled(MuiDrawer, {
  shouldForwardProp: (prop) => prop !== "open",
})(({ theme, open }) => ({
  width: drawerWidth,
  flexShrink: 0,
  whiteSpace: "nowrap",
  boxSizing: "border-box",
  "& .MuiDrawer-paper": {
    borderRight: `1px solid ${theme.palette.divider}`,
  },
  ...(open && {
    ...openedMixin(theme),
    "& .MuiDrawer-paper": { ...openedMixin(theme), borderRight: `1px solid ${theme.palette.divider}` },
  }),
  ...(!open && {
    ...closedMixin(theme),
    "& .MuiDrawer-paper": { ...closedMixin(theme), borderRight: `1px solid ${theme.palette.divider}` },
  }),
}));

// --- The Route Definition ---
// Which plan features each menu entry needs, as "Section" or "Section/Item".
const NAV_FEATURES: Record<string, string | readonly string[]> = {
  Activity: ["activity", "activity.counts"],
  "Call today": "customers.call_today",
  Break: "settings.festive",
  "User Configuration/Bill": "settings.bill",
  "User Configuration/New bill rules": ["customers.risk", "invoices.return_day", "customers.id_reading"],
  "User Configuration/Activity & Reasons": "activity",
  "User Configuration/Customer Tiers": "customers.levels",
  "Inventory/Maintenance": "maintenance",
  Messages: "messages",
  "Cash Locker": "cash_locker",
  Workforce: "workforce",
  "User Configuration/Phone Assistant": "phone_assistant",
  "Data Arena/Imports": "data.imports",
  "Data Arena/Add Machines": "data.add_machines",
  "Data Arena/Equipment Sheet": "data.equipment_sheet",
  "Data Arena/Exports": "data.exports",
  "Data Arena/Bulk Actions": ["data.imports", "data.exports"],
  "Data Arena/Downloads": ["data.imports", "data.exports"],
  "Data Arena/Job History": ["data.imports", "data.exports"],
  "Accounting/Overview": "accounting.overview",
  "Accounting/Invoices": "accounting.invoices",
  "Accounting/Payments": "accounting.payments",
  "Accounting/Hardware": "invoices.hardware",
  "Accounting/Expenses": "accounting.expenses",
  "Accounting/Receivables": "accounting.receivables",
  "Accounting/Journal": "accounting.journal",
  "Reports/Customers": "reports.customers",
  "Reports/Equipment": "reports.equipment",
  "Reports/Invoices": "reports.invoices",
  "Reports/Financials": "reports.financials",
  "Reports/Print Audit": "reports.audit",
  "User Configuration/Roles": "admin.roles",
  "User Configuration/Permissions": "admin.roles",
};

export const authenticatedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_authenticated",
  beforeLoad: () => {
    const isAuthenticated = useAuthStore.getState().isAuthenticated;
    if (!isAuthenticated) {
      throw redirect({ to: "/login" });
    }
  },
  component: AuthenticatedLayout,
});

/** The pages that have night colours. The others keep the original look until they are converted. */
const LOOK_PAGES = ["/dashboard", "/invoices", "/break", "/settings/bill", "/locked"];

// --- The Layout Component ---
function AuthenticatedLayout() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  // Inside the GearGrid Phone app the slim PhoneAppBar sits above the normal app bar.
  const inPhoneApp = isNativePhoneApp();
  const { t } = useTranslation();

  const user = useAuthStore((state) => state.user);
  const hasPermission = useAuthStore((state) => state.hasPermission);
  const { data: activityNotChecked = 0 } = useActivityNotCheckedCount();
  const planCheck = useMenuPlanChecker();
  // With the simple version on, Activity is in the menu itself and shows its own locked part.
  const lockedScreens = useLockedScreens().filter((s) => s.id !== "activity" || !planCheck("activity.counts"));
  const logout = useAuthStore((state) => state.logout);
  const { isSidebarOpen, toggleSidebar, setSidebarOpen } = useUiStore();
  const navigate = useNavigate();
  const location = useLocation();
  const look = useLook();
  const season = useSeason();
  const hasLook = LOOK_PAGES.some((p) => location.pathname === p || location.pathname.startsWith(`${p}/`));
  const onDashboard = location.pathname === "/dashboard";

  // Once signed in, fetch the non-critical pages in the background so they open instantly later.
  React.useEffect(() => {
    preloadSecondaryPages();
  }, []);
  const geeOn = useGeeOn();
  React.useEffect(() => {
    if (!geeOn) return;
    const later = setTimeout(warmGee, 4000);
    return () => clearTimeout(later);
  }, [geeOn]);

  const config = (user as any)?.configData ?? null;
  const businessName: string =
    (config?.business_display_name as string) || "GearGrid";
  const rawLogo = (config?.logo_url as string) || null;
  // Server-side uploads come back as relative paths like `/uploads/logos/foo.png`
  const apiOrigin = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/api\/?$/, "") || "";
  const logoUrl: string | null = rawLogo
    ? (rawLogo.startsWith("http") || rawLogo.startsWith("data:")
        ? rawLogo
        : `${apiOrigin}${rawLogo}`)
    : null;

  const [logoFailed, setLogoFailed] = useState(false);

  // State to track which sub-menus are expanded
  const [openMenus, setOpenMenus] = useState<{ [key: string]: boolean }>({
    Inventory: true,
    Accounting: true,
    Reports: true,
    "Data Arena": true,
  });

  type NavChild = {
    text: string;
    label?: string; // Translated display label; falls back to `text`
    path: string;
    icon?: React.ReactNode;
    search?: Record<string, string>;
    requiredPermission?: string;
  };
  type NavItem = {
    text: string;
    label?: string; // Translated display label; falls back to `text`
    icon: React.ReactNode;
    path?: string;
    search?: Record<string, string>;
    requiredPermission?: string;
    /** Shown only when the shop has the retail feature (and the user has requiredPermission). */
    retailOnly?: boolean;
    children?: NavChild[];
  };

  // 1. Updated Nav Items with distinct icons and nested children. Labels are
  // resolved via t(...) so the sidebar respects the active language. Each
  // parent's `text` is also the openMenus key — we keep it stable in English
  // ("Inventory", "Accounting", …) and only translate the display label.
  const allNavItems: NavItem[] = [
    { text: "Dashboard", label: t("nav.dashboard"), icon: <DashboardIcon />, path: "/dashboard" },
    {
      text: "Activity",
      label: t("nav.activity"),
      icon: (
        <Badge
          badgeContent={activityNotChecked > 99 ? "99+" : activityNotChecked}
          color="warning"
          invisible={activityNotChecked === 0}
          sx={{ "& .MuiBadge-badge": { fontSize: "0.62rem", height: 16, minWidth: 16, fontWeight: 800, fontVariantNumeric: "tabular-nums" } }}
        >
          <NotificationsOutlinedIcon />
        </Badge>
      ),
      path: "/activity",
      requiredPermission: "activity:view",
    },
    {
      text: "Inventory",
      label: t("nav.inventory"),
      icon: <InventoryIcon />,
      requiredPermission: "equipment:view",
      children: [
        { text: "All Equipment", label: t("nav.allEquipment"), path: "/equipment", icon: <ConstructionIcon fontSize="small" /> },
        { text: "Categories", label: t("nav.categories"), path: "/equipment-category", icon: <CategoryIcon fontSize="small" /> },
        { text: "Maintenance", label: t("nav.maintenance"), path: "/maintenance", icon: <HandymanIcon fontSize="small" /> },
      ],
    },
    {
      text: "Stock",
      label: t("nav.stock"),
      icon: <StorefrontOutlinedIcon />,
      path: "/stock",
      requiredPermission: "retail:view",
      retailOnly: true,
    },
    {
      text: "Customers",
      label: t("nav.customers"),
      icon: <PeopleIcon />,
      path: "/customers",
      requiredPermission: "customer:view",
    },
    {
      text: "Call today",
      label: t("nav.callToday"),
      icon: <PhoneInTalkOutlinedIcon />,
      path: "/call-today",
      requiredPermission: "customer:view",
    },
    {
      text: "Invoices",
      label: t("nav.invoices"),
      icon: <ReceiptIcon />,
      path: "/invoices",
      search: { mode: "manage" },
      requiredPermission: "invoice:view",
    },
    {
      text: "Messages",
      label: t("nav.messages"),
      icon: <WhatsAppIcon />,
      path: "/messages",
      search: { tab: "today" },
      requiredPermission: "whatsapp:send",
    },
    {
      text: "Cash Locker",
      label: t("nav.cashLocker"),
      icon: <PointOfSaleIcon />,
      path: "/locker",
      requiredPermission: "locker:count",
    },
    {
      text: "Data Arena",
      label: t("nav.dataArena"),
      icon: <StorageIcon />,
      requiredPermission: "data_arena:view",
      children: [
        { text: "Imports", label: t("nav.imports"), path: "/data-arena", search: { section: "imports" }, icon: <UploadFileIcon fontSize="small" /> },
        { text: "Add Machines", label: t("nav.addMachines"), path: "/data-arena", search: { section: "addMachines" }, icon: <PostAddIcon fontSize="small" /> },
        { text: "Equipment Sheet", label: t("nav.equipmentSheet"), path: "/data-arena", search: { section: "equipmentSheet" }, icon: <GridOnIcon fontSize="small" /> },
        { text: "Exports", label: t("nav.exports"), path: "/data-arena", search: { section: "exports" }, icon: <FileDownloadIcon fontSize="small" /> },
        { text: "Bulk Actions", label: t("nav.bulkActions"), path: "/data-arena", search: { section: "bulk" }, icon: <PlaylistAddCheckIcon fontSize="small" /> },
        { text: "Downloads", label: t("nav.downloads"), path: "/data-arena", search: { section: "downloads" }, icon: <FolderZipIcon fontSize="small" /> },
        { text: "Job History", label: t("nav.jobHistory"), path: "/data-arena", search: { section: "jobs" }, icon: <HistoryIcon fontSize="small" /> },
      ],
    },
    {
      text: "Workforce",
      label: t("nav.workforce"),
      icon: <BadgeIcon />,
      path: "/workforce",
      requiredPermission: "workforce:view",
    },
    {
      text: "Accounting",
      label: t("nav.accounting"),
      icon: <AccountBalanceIcon />,
      requiredPermission: "accounting:view",
      children: [
        { text: "Overview", label: t("nav.overview"), path: "/accounting", search: { tab: "overview" }, icon: <DashboardCustomizeIcon fontSize="small" /> },
        { text: "Invoices", label: t("nav.invoices"), path: "/accounting", search: { tab: "invoices" }, icon: <ReceiptIcon fontSize="small" /> },
        { text: "Payments", label: t("nav.payments"), path: "/accounting", search: { tab: "payments" }, icon: <PaidIcon fontSize="small" /> },
        { text: "Hardware", label: t("nav.hardware"), path: "/accounting", search: { tab: "hardware" }, icon: <Icon name="nut" size={20} /> },
        { text: "Expenses", label: t("nav.expenses"), path: "/accounting", search: { tab: "expenses" }, icon: <MoneyOffIcon fontSize="small" /> },
        { text: "Receivables", label: t("nav.receivables"), path: "/accounting", search: { tab: "receivables" }, icon: <AccountBalanceWalletIcon fontSize="small" /> },
        { text: "Journal", label: t("nav.journal"), path: "/accounting", search: { tab: "journal" }, icon: <MenuBookIcon fontSize="small" /> },
      ],
    },
    {
      text: "Reports",
      label: t("nav.reports"),
      icon: <AssessmentIcon />,
      requiredPermission: "accounting:view",
      children: [
        { text: "Customers", label: t("nav.customers"), path: "/reports", search: { category: "customers" }, icon: <PeopleIcon fontSize="small" /> },
        { text: "Equipment", label: t("nav.equipment"), path: "/reports", search: { category: "equipment" }, icon: <ConstructionIcon fontSize="small" /> },
        { text: "Invoices", label: t("nav.invoices"), path: "/reports", search: { category: "invoices" }, icon: <ReceiptIcon fontSize="small" /> },
        { text: "Financials", label: t("nav.financials"), path: "/reports", search: { category: "financials" }, icon: <PieChartIcon fontSize="small" /> },
        { text: "Print Audit", label: t("pages._authenticated.printAudit"), path: "/reports", search: { category: "audit" }, icon: <PrintIcon fontSize="small" />, requiredPermission: "invoice:print_log:view" },
      ],
    },
    {
      text: "User Configuration",
      label: t("nav.userConfig"),
      icon: <AdminPanelSettingsIcon />,
      children: [
        { text: "Users", label: t("nav.users"), path: "/admin/users", icon: <PeopleIcon fontSize="small" /> },
        { text: "Locations", label: t("nav.locations"), path: "/admin/locations", icon: <PlaceOutlinedIcon fontSize="small" />, requiredPermission: "warehouse:view" },
        { text: "Roles", label: t("nav.roles"), path: "/admin/roles", icon: <AdminPanelSettingsIcon fontSize="small" /> },
        { text: "Permissions", label: t("nav.permissions"), path: "/permissions", icon: <SecurityIcon fontSize="small" /> },
        { text: "Bill", label: t("nav.billSettings"), path: "/settings/bill", icon: <PrintIcon fontSize="small" />, requiredPermission: "config:manage" },
        { text: "New bill rules", label: t("nav.billRules"), path: "/settings/new-bill", icon: <GppMaybeOutlinedIcon fontSize="small" />, requiredPermission: "config:manage" },
        { text: "Phone Assistant", label: t("nav.phoneAssistant"), path: "/settings/phone-assistant", icon: <PhoneAndroidOutlinedIcon fontSize="small" />, requiredPermission: "devices:manage" },
        { text: "Activity & Reasons", label: t("nav.activitySettings"), path: "/settings/activity", icon: <TuneOutlinedIcon fontSize="small" />, requiredPermission: "activity:view" },
        { text: "Customer Tiers", label: t("nav.customerTiers"), path: "/settings/customers/tiers", icon: <StarOutlineIcon fontSize="small" />, requiredPermission: "config:manage" },
      ],
    },
  ];

  if (look) allNavItems.push({ text: "Break", label: t("nav.break"), icon: <CardGiftcardIcon />, path: "/break" });

  // 2. Filter the items based on permissions (supports both granular and legacy fallback)
  const planAllowsNav = (parent: string, child?: string) => {
    const keys = NAV_FEATURES[child ? `${parent}/${child}` : parent];
    return !keys || planCheck(keys);
  };
  const visibleNavItems = allNavItems.filter((item) => {
    // Stock: retail shops only, and strictly retail:view (no fallback to the legacy inventory flag).
    if (item.retailOnly) return canOpenStock(user);
    if (!planAllowsNav(item.text)) return false;
    // A section with nothing left in it goes too.
    if (item.children && !item.children.some((c) => planAllowsNav(item.text, c.text))) return false;
    if (!item.requiredPermission) return true;
    return hasPermission(item.requiredPermission) || hasPermission("inventory_permission");
  });

  const handleDrawerToggle = () => {
    toggleSidebar();
  };

  // Smart handler: Opens sidebar if closed, otherwise toggles the collapse
  const handleParentClick = (text: string) => {
    if (!isSidebarOpen) {
      setSidebarOpen(true);
      setOpenMenus((prev) => ({ ...prev, [text]: true }));
    } else {
      setOpenMenus((prev) => ({ ...prev, [text]: !prev[text] }));
    }
  };

  const drawerContent = (
    <>
      <DrawerHeader>
        {isSidebarOpen && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, ml: 0.5, minWidth: 0 }}>
            {logoUrl && !logoFailed ? (
              <Box
                component="img"
                src={logoUrl}
                alt={businessName}
                onError={() => setLogoFailed(true)}
                sx={{ width: 30, height: 30, borderRadius: 1, objectFit: "contain", flexShrink: 0 }}
              />
            ) : (
              <Avatar sx={{ width: 30, height: 30, bgcolor: "primary.main", color: "primary.contrastText", fontSize: "0.85rem", fontWeight: 700 }}>
                {businessName.charAt(0).toUpperCase()}
              </Avatar>
            )}
            <Typography
              variant="subtitle1"
              noWrap
              sx={{ fontSize: "0.95rem", fontWeight: 700, color: "text.primary" }}
            >
              {businessName}
            </Typography>
          </Box>
        )}
        <IconButton onClick={handleDrawerToggle}>
          <ChevronLeftIcon />
        </IconButton>
      </DrawerHeader>

      <Divider />

      <List sx={{ flexGrow: 1, px: 1 }}>
        {visibleNavItems.map((item) => (
          <React.Fragment key={item.text}>
            {/* If the item has children, render an expandable parent */}
            {item.children ? (
              <>
                <Tooltip
                  title={!isSidebarOpen ? (item.label || item.text) : ""}
                  placement="right"
                >
                  <ListItem disablePadding sx={{ display: "block", mb: 0.5 }}>
                    <ListItemButton
                      onClick={() => handleParentClick(item.text)}
                      sx={{
                        minHeight: 48,
                        justifyContent: isSidebarOpen ? "initial" : "center",
                        px: 2.5,
                        borderRadius: 2,
                        color: "text.secondary",
                        "&:hover": { bgcolor: "action.hover" },
                      }}
                    >
                      <ListItemIcon
                        sx={{
                          minWidth: 0,
                          mr: isSidebarOpen ? 2 : "auto",
                          justifyContent: "center",
                          color: "inherit",
                        }}
                      >
                        {item.icon}
                      </ListItemIcon>
                      <ListItemText
                        primary={item.label || item.text}
                        sx={{ opacity: isSidebarOpen ? 1 : 0 }}
                        primaryTypographyProps={{ fontWeight: 500 }}
                      />
                      {isSidebarOpen &&
                        (openMenus[item.text] ? (
                          <ExpandLess color="action" />
                        ) : (
                          <ExpandMore color="action" />
                        ))}
                    </ListItemButton>
                  </ListItem>
                </Tooltip>

                {/* The collapsible sub-menu */}
                <Collapse
                  in={openMenus[item.text] && isSidebarOpen}
                  timeout="auto"
                  unmountOnExit
                >
                  <List component="div" disablePadding>
                    {item.children
                      .filter((child) => planAllowsNav(item.text, child.text) && (!child.requiredPermission || hasPermission(child.requiredPermission)))
                      .map((child) => {
                      const childSearch = child.search || {};
                      const currentSearch = (location.search as Record<string, string>) || {};
                      const isActive =
                        location.pathname === child.path &&
                        Object.entries(childSearch).every(
                          ([k, v]) => currentSearch[k] === v
                        ) &&
                        // For children that carry no search params, only highlight when
                        // current URL also has no relevant search params (avoid two
                        // siblings both lighting up on a fresh /reports load).
                        (Object.keys(childSearch).length > 0 ||
                          Object.keys(currentSearch).length === 0);
                      return (
                      <ListItemButton
                        key={`${child.text}-${child.path}-${JSON.stringify(child.search || {})}`}
                        onClick={() => {
                          navigate({
                            to: child.path,
                            search: childSearch as any,
                          });
                          if (isMobile) setSidebarOpen(false);
                        }}
                        sx={{
                          pl: 4, // Indent the sub-items
                          mb: 0.5,
                          minHeight: 40,
                          borderRadius: 2,
                          color: isActive ? "primary.main" : "text.secondary",
                          bgcolor: isActive
                            ? (t: Theme) => `${t.palette.primary.main}1a`
                            : "transparent",
                          "&:hover": {
                            bgcolor: isActive
                              ? (t: Theme) => `${t.palette.primary.main}26`
                              : "action.hover",
                          },
                          "& .MuiListItemIcon-root": {
                            color: isActive ? "primary.main" : "inherit",
                          },
                        }}
                      >
                        <ListItemIcon
                          sx={{ minWidth: 0, mr: 2, color: "inherit" }}
                        >
                          {child.icon ? (
                            child.icon
                          ) : (
                            <FiberManualRecordIcon
                              sx={{ fontSize: 10, color: "inherit" }}
                            />
                          )}
                        </ListItemIcon>
                        <ListItemText
                          primary={child.label || child.text}
                          primaryTypographyProps={{
                            fontSize: "0.875rem",
                            fontWeight: 500,
                          }}
                        />
                      </ListItemButton>
                      );
                    })}
                  </List>
                </Collapse>
              </>
            ) : (
              /* Normal standalone items (Dashboard, Customers, etc) */
              <Tooltip
                title={!isSidebarOpen ? (item.label || item.text) : ""}
                placement="right"
              >
                <ListItem disablePadding sx={{ display: "block", mb: 0.5 }}>
                  <ListItemButton
                    component={Link}
                    to={item.path}
                    {...(item.search ? { search: item.search as any } : {})}
                    activeProps={{
                      sx: {
                        bgcolor: (t: Theme) => `${t.palette.primary.main}1a`,
                        color: "primary.main",
                        borderRadius: 2,
                        "&:hover": { bgcolor: (t: Theme) => `${t.palette.primary.main}26` },
                        "& .MuiListItemIcon-root": { color: "primary.main" },
                      },
                    }}
                    inactiveProps={{
                      sx: {
                        color: "text.secondary",
                        borderRadius: 2,
                        "&:hover": { bgcolor: "action.hover" },
                      },
                    }}
                    onClick={() => isMobile && setSidebarOpen(false)}
                    sx={{
                      minHeight: 48,
                      justifyContent: isSidebarOpen ? "initial" : "center",
                      px: 2.5,
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: 0,
                        mr: isSidebarOpen ? 2 : "auto",
                        justifyContent: "center",
                        color: "inherit",
                      }}
                    >
                      {item.icon}
                    </ListItemIcon>
                    <ListItemText
                      primary={item.label || item.text}
                      sx={{ opacity: isSidebarOpen ? 1 : 0 }}
                      primaryTypographyProps={{ fontWeight: 500 }}
                    />
                  </ListItemButton>
                </ListItem>
              </Tooltip>
            )}
          </React.Fragment>
        ))}
        <LockedMenu screens={lockedScreens} open={isSidebarOpen} onPick={() => isMobile && setSidebarOpen(false)} />
      </List>

      <Divider />

      <List sx={{ px: 1 }}>
        <ListItem disablePadding sx={{ display: "block" }}>
          <ListItemButton
            onClick={logout}
            sx={{
              minHeight: 48,
              justifyContent: isSidebarOpen ? "initial" : "center",
              px: 2.5,
              color: "error.main",
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 0,
                mr: isSidebarOpen ? 2 : "auto",
                justifyContent: "center",
                color: "inherit",
              }}
            >
              <LogoutIcon />
            </ListItemIcon>
            <ListItemText
              primary={t("pages._authenticated.logOut")}
              sx={{ opacity: isSidebarOpen ? 1 : 0 }}
            />
          </ListItemButton>
        </ListItem>
      </List>
      <SeasonPart of={season?.frame?.MenuFoot} />
    </>
  );

  return (
    <LookArea>
    <OverlayProvider>
    <Box
      sx={[{
        display: "flex",
        minHeight: "100vh",
        bgcolor: "background.default",
        color: "text.primary",
      }, (th) => th.lookVars]}
    >
      <PhoneAppBar />
      <MuiAppBar
        position="fixed"
        elevation={0}
        sx={{
          top: inPhoneApp ? `${PHONE_BAR_HEIGHT}px` : 0,
          bgcolor: "background.paper",
          borderBottom: "1px solid",
          borderColor: "divider",
          zIndex: theme.zIndex.drawer + 1,
          width: isMobile
            ? "100%"
            : `calc(100% - ${isSidebarOpen ? drawerWidth : 65}px)`,
          transition: theme.transitions.create(["width", "margin"], {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.leavingScreen,
          }),
        }}
      >
        {!(onDashboard && season?.dashboard?.HeaderScene) && <SeasonPart of={season?.frame?.TopBar} />}
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label={t("pages._authenticated.openDrawer")}
            onClick={handleDrawerToggle}
            edge="start"
            sx={{
              mr: 2,
              color: "text.secondary",
              ...(isSidebarOpen && !isMobile && { display: "none" }),
            }}
          >
            <MenuIcon />
          </IconButton>
          {(!isSidebarOpen || isMobile) && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
              {logoUrl && !logoFailed ? (
                <Box
                  component="img"
                  src={logoUrl}
                  alt={businessName}
                  onError={() => setLogoFailed(true)}
                  sx={{ width: 26, height: 26, borderRadius: 1, objectFit: "contain", flexShrink: 0 }}
                />
              ) : (
                <Avatar sx={{ width: 26, height: 26, bgcolor: "primary.main", color: "primary.contrastText", fontSize: "0.75rem", fontWeight: 700 }}>
                  {businessName.charAt(0).toUpperCase()}
                </Avatar>
              )}
              <Typography
                variant="subtitle1"
                color="text.primary"
                noWrap
                sx={{ fontSize: "0.95rem", fontWeight: 700 }}
              >
                {businessName}
              </Typography>
            </Box>
          )}
          <Box sx={{ flexGrow: 1 }} />
          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 0.5, sm: 1.5 } }}>
            <SupportBar />
            <LookSwitch />
            <SinhalaTypingToggle />
            <RetailTopBar />
            <LearnButton />
            <AskButton />
            <NotificationBellSafe />
            <Typography
              variant="body2"
              color="text.primary"
              sx={{ display: { xs: "none", sm: "block" } }}
            >
              {user?.username}
            </Typography>
            <AppBarUserMenu />
          </Box>
        </Toolbar>
      </MuiAppBar>

      {isMobile ? (
        <MuiDrawer
          variant="temporary"
          open={isSidebarOpen}
          onClose={() => setSidebarOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: drawerWidth,
            },
          }}
        >
          {drawerContent}
        </MuiDrawer>
      ) : (
        <Drawer variant="permanent" open={isSidebarOpen}>
          {drawerContent}
        </Drawer>
      )}

      <OriginalArea when={!hasLook}>
      <Box
        component="main"
        sx={[{
          position: "relative",
          isolation: "isolate",
          color: "text.primary",
          background: (th) => (look && hasLook ? `linear-gradient(${look.sky.join(", ")})` : th.palette.background.default),
          flexGrow: 1,
          p: { xs: 1.5, sm: 2, md: 3 },
          width: "100%",
          minWidth: 0,
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          overflowY: "auto",
          overflowX: "hidden",
        }, (th) => th.lookVars]}
      >
        {hasLook && !onDashboard && season?.frame?.Backdrop && (
          <Box sx={{ position: "absolute", inset: 0, zIndex: -1 }}><SeasonPart of={season.frame.Backdrop} /></Box>
        )}
        {inPhoneApp && <Box sx={{ height: PHONE_BAR_HEIGHT, flexShrink: 0 }} />}
        <DrawerHeader sx={{ flexShrink: 0 }} />
        <PaymentNotice />
        <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <Outlet />
        </Box>
        <PairedSignatureWatcher />
        <IncomingCallToast />
        <LockerOpeningPrompt />
        <PlanSync />
        <ForcePasswordChange />
        <CommandBarHost />
        <BillPrintHost />
      </Box>
      </OriginalArea>
    </Box>
    </OverlayProvider>
    </LookArea>
  );
}
