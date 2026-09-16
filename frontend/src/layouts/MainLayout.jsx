import { useState, useEffect, useContext } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import {
  Box,
  Drawer,
  Toolbar,
  Typography,
  AppBar,
  IconButton,
  Avatar,
  Stack,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Menu,
  MenuItem,
  useMediaQuery,
  useTheme,
  Tooltip,
} from "@mui/material";

import MenuIcon from "@mui/icons-material/Menu";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import CloseIcon from "@mui/icons-material/Close";
import DashboardIcon from "@mui/icons-material/Dashboard";
import HomeIcon from "@mui/icons-material/Home";
import EventIcon from "@mui/icons-material/Event";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import PaymentsIcon from "@mui/icons-material/Payments";
import AssessmentIcon from "@mui/icons-material/Assessment";
import PeopleIcon from "@mui/icons-material/People";
import SecurityIcon from "@mui/icons-material/Security";
import CorporateFareIcon from "@mui/icons-material/CorporateFare";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LogoutIcon from "@mui/icons-material/Logout";
import TranslateIcon from "@mui/icons-material/Translate";
import toast from "react-hot-toast";

import { ThemeContext } from "../context/ThemeContext";
import { AuthContext } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getOrganizationsApi, switchOrganizationApi } from "../services/organizationService";

const drawerWidth = 260;

const menus = [
  { key: "nav.dashboard", label: "Dashboard", path: "/dashboard", icon: <DashboardIcon /> },
  { key: "nav.households", label: "Households", path: "/households", icon: <HomeIcon />, permission: "households.view" },
  { key: "nav.events", label: "Events", path: "/events", icon: <EventIcon />, permission: "events.view" },
  { key: "nav.donations", label: "Donations", path: "/donations", icon: <VolunteerActivismIcon />, permission: "donations.view" },
  { key: "nav.daily_collection", label: "Daily Collection", path: "/daily-collection", icon: <AccountBalanceWalletIcon />, permission: "daily_collection.view" },
  { key: "nav.expenses", label: "Expenses", path: "/expenses", icon: <PaymentsIcon />, permission: "expenses.view" },
  { key: "nav.financial_reports", label: "Financial Reports", path: "/reports/event-financials", icon: <AssessmentIcon />, permission: "reports.view" },
  { key: "nav.organizations", label: "Organizations", path: "/organizations", icon: <CorporateFareIcon />, adminOnly: true },
  { key: "nav.users", label: "Users & Team", path: "/users", icon: <PeopleIcon />, permission: "users.manage", adminOnly: true },
  { key: "nav.permissions", label: "Roles & Permissions", path: "/permissions", icon: <SecurityIcon />, permission: "users.manage", adminOnly: true },
];

export default function MainLayout() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(() => {
    const saved = localStorage.getItem("sidebar_desktop_open");
    return saved !== null ? saved === "true" : true;
  });
  const [anchorEl, setAnchorEl] = useState(null);
  const [langAnchorEl, setLangAnchorEl] = useState(null);
  const [orgAnchorEl, setOrgAnchorEl] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [currentOrg, setCurrentOrg] = useState(null);

  const { mode, toggleTheme } = useContext(ThemeContext);
  const { user, logout, can, isAdmin, isSuperAdmin } = useContext(AuthContext);
  const { language, setLanguage, supportedLanguages, currentLanguage, t, isHindi } = useLanguage();
  const navigate = useNavigate();

  const activeUser = user || JSON.parse(localStorage.getItem("user") || "{}");

  const loadOrganizations = async () => {
    try {
      const res = await getOrganizationsApi();
      const list = res.data?.data || [];
      setOrganizations(Array.isArray(list) ? list : []);
      const curId = res.data?.current_organization_id || activeUser?.organization_id || 1;
      const found = list.find((o) => o.id === curId);
      setCurrentOrg(found || list[0] || null);
    } catch (e) {
      console.warn("Could not fetch organizations for header:", e);
    }
  };

  useEffect(() => {
    if (isAdmin || isSuperAdmin) {
      loadOrganizations();
    }
  }, [user]);

  useEffect(() => {
    const handleOrgUpdated = () => {
      loadOrganizations();
    };
    window.addEventListener("organizationUpdated", handleOrgUpdated);
    return () => window.removeEventListener("organizationUpdated", handleOrgUpdated);
  }, []);

  const handleSwitchOrganization = async (orgId) => {
    try {
      setOrgAnchorEl(null);
      await switchOrganizationApi(orgId);
      toast.success(isHindi ? "संस्थान बदला गया" : "Switched organization");
      window.location.reload();
    } catch (err) {
      toast.error(isHindi ? "संस्थान बदलने में विफल" : "Failed to switch organization");
    }
  };

  const visibleMenus = menus.filter((menu) => {
    if (menu.adminOnly && !isAdmin && !can("users.manage")) return false;
    if (menu.permission && !can(menu.permission)) return false;
    return true;
  });

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleDesktopToggle = () => {
    setDesktopOpen((prev) => {
      const next = !prev;
      localStorage.setItem("sidebar_desktop_open", String(next));
      return next;
    });
  };

  const handleUserMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleUserMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleUserMenuClose();
    logout();
    toast.success("Signed out successfully");
    navigate("/");
  };

  const drawerContent = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Brand Header */}
      <Box
        sx={{
          p: 2.5,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          minHeight: 70,
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 44,
              height: 44,
              borderRadius: 3,
              background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
              color: "#ffffff",
              boxShadow: "0 6px 18px rgba(99, 102, 241, 0.35)",
              flexShrink: 0,
            }}
          >
            <VolunteerActivismIcon sx={{ fontSize: 24 }} />
          </Box>
          <Box>
            <Typography
              variant="subtitle1"
              fontWeight={800}
              sx={{
                lineHeight: 1.2,
                background: "linear-gradient(90deg, #6366F1, #8B5CF6)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              JMD Khudel
            </Typography>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              {isHindi ? "उत्सव व दान प्रबंधन" : "Event & Donation"}
            </Typography>
          </Box>
        </Stack>

        {isMobile && (
          <IconButton size="small" onClick={() => setMobileOpen(false)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        )}
      </Box>

      <Divider sx={{ borderColor: "divider" }} />

      {/* Nav Menu */}
      <List sx={{ px: 2, py: 2, flexGrow: 1 }}>
        {visibleMenus.map((menu) => (
          <ListItemButton
            key={menu.path}
            component={NavLink}
            to={menu.path}
            onClick={() => isMobile && setMobileOpen(false)}
            sx={{
              my: 0.8,
              py: 1.2,
              px: 2,
              borderRadius: 3,
              transition: "all 0.2s ease",
              color: "text.secondary",
              "&:hover": {
                background:
                  mode === "dark"
                    ? "rgba(99, 102, 241, 0.12)"
                    : "rgba(99, 102, 241, 0.08)",
                color: "primary.main",
                transform: "translateX(4px)",
                "& .MuiListItemIcon-root": {
                  color: "primary.main",
                },
              },
              "&.active": {
                background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                color: "#ffffff",
                boxShadow: "0 8px 20px rgba(99, 102, 241, 0.35)",
                "& .MuiListItemIcon-root": {
                  color: "#ffffff",
                },
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 38, color: "inherit" }}>
              {menu.icon}
            </ListItemIcon>
            <ListItemText
              primary={t(menu.key, menu.label)}
              primaryTypographyProps={{
                fontWeight: 600,
                fontSize: "0.925rem",
              }}
            />
          </ListItemButton>
        ))}
      </List>

      <Divider sx={{ borderColor: "divider" }} />

      {/* User Footer Profile */}
      <Box sx={{ p: 2 }}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Avatar
            sx={{
              width: 38,
              height: 38,
              fontSize: "0.95rem",
              fontWeight: 700,
              background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
            }}
          >
            {activeUser?.name?.charAt(0) || "A"}
          </Avatar>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography
              variant="body2"
              fontWeight={700}
              noWrap
              sx={{ color: "text.primary" }}
            >
              {activeUser?.name || "Admin User"}
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              noWrap
              sx={{ textTransform: "capitalize", display: "block" }}
            >
              {activeUser?.role || "Administrator"}
            </Typography>
          </Box>
          <IconButton
            size="small"
            onClick={handleLogout}
            title="Sign out"
            sx={{
              color: "text.secondary",
              "&:hover": { color: "error.main" },
            }}
          >
            <LogoutIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        width: "100%",
        maxWidth: "100vw",
        overflowX: "hidden",
        position: "relative",
        bgcolor: "background.default",
      }}
    >
      {/* Top Navigation Bar */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          top: 0,
          right: 0,
          width: { xs: "100%", md: desktopOpen ? `calc(100% - ${drawerWidth}px)` : "100%" },
          ml: { xs: 0, md: desktopOpen ? `${drawerWidth}px` : 0 },
          transition: (th) =>
            th.transitions.create(["width", "margin", "left"], {
              easing: th.transitions.easing.sharp,
              duration: th.transitions.duration.standard,
            }),
          zIndex: 1100,
          backdropFilter: "blur(20px)",
          bgcolor: (th) =>
            th.palette.mode === "dark"
              ? "rgba(15, 23, 42, 0.85)"
              : "rgba(255, 255, 255, 0.85)",
          borderBottom: "1px solid",
          borderColor: "divider",
          color: "text.primary",
        }}
      >
        <Toolbar sx={{ display: "flex", justifyContent: "space-between", px: { xs: 2, sm: 2.5, md: 3 } }}>
          <Stack direction="row" alignItems="center" spacing={0.5} sx={{ minWidth: 0 }}>
            {/* Mobile Hamburger Toggle Button */}
            <IconButton
              color="inherit"
              aria-label="open drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: { xs: 0.5, sm: 1 }, display: { md: "none" }, p: 0.8 }}
            >
              <MenuIcon />
            </IconButton>

            {/* Desktop Sidebar Toggle Button (Only on desktop) */}
            <Tooltip
              title={
                desktopOpen
                  ? isHindi
                    ? "साइडबार छिपाएं"
                    : "Collapse sidebar"
                  : isHindi
                  ? "साइडबार दिखाएं"
                  : "Expand sidebar"
              }
            >
              <IconButton
                color="inherit"
                aria-label="toggle desktop sidebar"
                edge="start"
                onClick={handleDesktopToggle}
                sx={{
                  mr: 1.5,
                  display: { xs: "none", md: "inline-flex" },
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 2.5,
                  p: 0.8,
                  "&:hover": {
                    background: "rgba(99, 102, 241, 0.08)",
                  },
                }}
              >
                {desktopOpen ? <MenuOpenIcon fontSize="small" /> : <MenuIcon fontSize="small" />}
              </IconButton>
            </Tooltip>

            {/* Brand Title visible on mobile or when desktop sidebar is collapsed */}
            {(isMobile || !desktopOpen) && (
              <Typography
                variant="subtitle1"
                fontWeight={800}
                noWrap
                sx={{
                  fontSize: { xs: "0.95rem", sm: "1.1rem" },
                  background: "linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  maxWidth: { xs: 110, sm: "none" },
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                JMD Khudel
              </Typography>
            )}
          </Stack>

          <Stack direction="row" spacing={{ xs: 0.6, sm: 1.2 }} alignItems="center">
            {/* Organization Switcher (Admins & Super Admins) */}
            {(isSuperAdmin || isAdmin) && organizations.length > 0 && (
              <>
                <IconButton
                  onClick={(e) => setOrgAnchorEl(e.currentTarget)}
                  title={isHindi ? "संस्थान बदलें" : "Switch Organization"}
                  sx={{
                    border: "1.5px solid",
                    borderColor: "primary.main",
                    bgcolor: "rgba(99, 102, 241, 0.08)",
                    borderRadius: 3,
                    px: { xs: 0.8, sm: 1.5 },
                    py: 0.5,
                    gap: { xs: 0.4, sm: 0.8 },
                    "&:hover": {
                      bgcolor: "rgba(99, 102, 241, 0.16)",
                    },
                  }}
                >
                  <CorporateFareIcon fontSize="small" sx={{ color: "primary.main", fontSize: { xs: "1rem", sm: "1.15rem" } }} />
                  <Typography
                    variant="caption"
                    fontWeight={800}
                    sx={{
                      color: "primary.main",
                      fontSize: { xs: "0.72rem", sm: "0.8rem" },
                      maxWidth: { xs: 65, sm: 160 },
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {currentOrg?.name || (isHindi ? "संस्थान" : "Organization")}
                  </Typography>
                  <SwapHorizIcon fontSize="small" sx={{ color: "primary.main", fontSize: { xs: "0.85rem", sm: "1rem" } }} />
                </IconButton>

                <Menu
                  anchorEl={orgAnchorEl}
                  open={Boolean(orgAnchorEl)}
                  onClose={() => setOrgAnchorEl(null)}
                  transformOrigin={{ horizontal: "right", vertical: "top" }}
                  anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                  PaperProps={{
                    elevation: 0,
                    sx: {
                      overflow: "visible",
                      filter: "drop-shadow(0px 10px 20px rgba(0,0,0,0.15))",
                      mt: 1.5,
                      minWidth: 240,
                      maxWidth: 320,
                      borderRadius: 3,
                      border: "1px solid",
                      borderColor: "divider",
                      p: 1,
                    },
                  }}
                >
                  <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ px: 1.5, py: 0.5, display: "block", textTransform: "uppercase" }}>
                    {isHindi ? "संस्थान चुनें" : "Select Organization"}
                  </Typography>
                  <Divider sx={{ my: 0.5 }} />

                  {organizations.map((org) => {
                    const isSelected = org.id === currentOrg?.id;
                    return (
                      <MenuItem
                        key={org.id}
                        selected={isSelected}
                        onClick={() => handleSwitchOrganization(org.id)}
                        sx={{
                          py: 1,
                          px: 1.5,
                          borderRadius: 2,
                          my: 0.3,
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontWeight: isSelected ? 800 : 500,
                        }}
                      >
                        <Box sx={{ minWidth: 0, pr: 1 }}>
                          <Typography variant="body2" fontWeight={isSelected ? 800 : 600} noWrap>
                            {org.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {org.city ? `${org.city} • ` : ""}{org.events_count || 0} {isHindi ? "आयोजन" : "events"}
                          </Typography>
                        </Box>
                        {isSelected && (
                          <Typography variant="caption" sx={{ color: "success.main", fontWeight: 800, flexShrink: 0 }}>
                            ● {isHindi ? "सक्रिय" : "Active"}
                          </Typography>
                        )}
                      </MenuItem>
                    );
                  })}

                  <Divider sx={{ my: 0.5 }} />
                  <MenuItem
                    onClick={() => {
                      setOrgAnchorEl(null);
                      navigate("/organizations");
                    }}
                    sx={{
                      py: 1,
                      px: 1.5,
                      borderRadius: 2,
                      color: "primary.main",
                      fontWeight: 700,
                      fontSize: "0.85rem",
                    }}
                  >
                    + {isHindi ? "सभी संस्थान प्रबंधित करें" : "Manage All Organizations"}
                  </MenuItem>
                </Menu>
              </>
            )}

            {/* Language Selector Button */}
            <IconButton
              onClick={(e) => setLangAnchorEl(e.currentTarget)}
              title={t("nav.language", "Language")}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
                px: 1.2,
                py: 0.6,
                gap: 0.6,
                "&:hover": {
                  background: "rgba(99, 102, 241, 0.08)",
                },
              }}
            >
              <TranslateIcon fontSize="small" sx={{ color: "primary.main", fontSize: "1.1rem" }} />
              <Typography
                variant="caption"
                fontWeight={800}
                sx={{
                  color: "text.primary",
                  fontSize: "0.78rem",
                  letterSpacing: "0.5px",
                }}
              >
                {currentLanguage?.shortLabel || "EN"}
              </Typography>
            </IconButton>

            {/* Language Selection Dropdown Menu */}
            <Menu
              anchorEl={langAnchorEl}
              open={Boolean(langAnchorEl)}
              onClose={() => setLangAnchorEl(null)}
              transformOrigin={{ horizontal: "right", vertical: "top" }}
              anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
              PaperProps={{
                elevation: 0,
                sx: {
                  overflow: "visible",
                  filter: "drop-shadow(0px 10px 20px rgba(0,0,0,0.15))",
                  mt: 1.5,
                  minWidth: 160,
                  borderRadius: 3,
                  border: "1px solid",
                  borderColor: "divider",
                  "& .MuiMenuItem-root": {
                    px: 2,
                    py: 1.2,
                    borderRadius: 2,
                    mx: 1,
                    my: 0.3,
                  },
                },
              }}
            >
              {supportedLanguages.map((lang) => (
                <MenuItem
                  key={lang.code}
                  selected={language === lang.code}
                  onClick={() => {
                    setLanguage(lang.code);
                    setLangAnchorEl(null);
                  }}
                  sx={{
                    fontWeight: language === lang.code ? 800 : 500,
                    color: language === lang.code ? "primary.main" : "text.primary",
                  }}
                >
                  {lang.label}
                </MenuItem>
              ))}
            </Menu>

            {/* Theme Toggle */}
            <IconButton
              onClick={toggleTheme}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
                p: 0.9,
                "&:hover": {
                  background: "rgba(99, 102, 241, 0.08)",
                },
              }}
            >
              {mode === "light" ? (
                <DarkModeIcon fontSize="small" />
              ) : (
                <LightModeIcon fontSize="small" sx={{ color: "#f59e0b" }} />
              )}
            </IconButton>

            {/* User Avatar Menu */}
            <IconButton onClick={handleUserMenuOpen} sx={{ p: 0.5 }}>
              <Avatar
                sx={{
                  width: 36,
                  height: 36,
                  fontSize: "0.9rem",
                  fontWeight: 700,
                  background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                  boxShadow: "0 4px 10px rgba(99, 102, 241, 0.3)",
                }}
              >
                {activeUser?.name?.charAt(0) || "A"}
              </Avatar>
            </IconButton>

            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleUserMenuClose}
              transformOrigin={{ horizontal: "right", vertical: "top" }}
              anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
              PaperProps={{
                elevation: 0,
                sx: {
                  overflow: "visible",
                  filter: "drop-shadow(0px 10px 20px rgba(0,0,0,0.15))",
                  mt: 1.5,
                  minWidth: 200,
                  borderRadius: 3,
                  border: "1px solid",
                  borderColor: "divider",
                  "& .MuiMenuItem-root": {
                    px: 2,
                    py: 1.2,
                    borderRadius: 2,
                    mx: 1,
                    my: 0.3,
                  },
                },
              }}
            >
              <Box sx={{ px: 2, py: 1.5 }}>
                <Typography variant="body2" fontWeight={700}>
                  {activeUser?.name || "Admin"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {activeUser?.email || "admin@example.com"}
                </Typography>
              </Box>
              <Divider sx={{ my: 0.5 }} />

              <MenuItem onClick={() => { toggleLanguage(); handleUserMenuClose(); }}>
                <ListItemIcon>
                  <TranslateIcon fontSize="small" />
                </ListItemIcon>
                {language === "hi" ? "Switch to English" : "हिंदी भाषा चुनें"}
              </MenuItem>

              <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
                <ListItemIcon sx={{ color: "error.main" }}>
                  <LogoutIcon fontSize="small" />
                </ListItemIcon>
                {t("logout", "Sign out")}
              </MenuItem>
            </Menu>
          </Stack>
        </Toolbar>
      </AppBar>

      {/* Navigation Drawers */}
      <Box
        component="nav"
        sx={{
          width: { md: desktopOpen ? drawerWidth : 0 },
          flexShrink: { md: 0 },
          transition: (th) =>
            th.transitions.create("width", {
              easing: th.transitions.easing.sharp,
              duration: th.transitions.duration.standard,
            }),
        }}
      >
        {/* Mobile Temporary Drawer with higher zIndex */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            zIndex: 1400,
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: drawerWidth,
              bgcolor: (th) =>
                th.palette.mode === "dark" ? "#0f172a" : "#ffffff",
              borderRight: "1px solid",
              borderColor: "divider",
            },
          }}
        >
          {drawerContent}
        </Drawer>

        {/* Desktop Persistent Drawer with collapse / expand animation */}
        <Drawer
          variant="persistent"
          open={desktopOpen}
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: drawerWidth,
              bgcolor: (th) =>
                th.palette.mode === "dark" ? "#0f172a" : "#ffffff",
              borderRight: "1px solid",
              borderColor: "divider",
              zIndex: 1200,
              transition: (th) =>
                th.transitions.create("transform", {
                  easing: th.transitions.easing.sharp,
                  duration: th.transitions.duration.standard,
                }),
            },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          maxWidth: "100%",
          boxSizing: "border-box",
          width: { xs: "100%", md: desktopOpen ? `calc(100% - ${drawerWidth}px)` : "100%" },
          minHeight: "100vh",
          px: { xs: 2, sm: 2.5, md: 3 },
          pb: { xs: 4, sm: 5, md: 6 },
          pt: { xs: 2, sm: 2.5, md: 3 },
          overflowX: "hidden",
          transition: (th) =>
            th.transitions.create(["width", "margin"], {
              easing: th.transitions.easing.sharp,
              duration: th.transitions.duration.standard,
            }),
        }}
      >
        {/* Spacer for fixed AppBar so content is never hidden underneath */}
        <Toolbar />

        <Outlet />
      </Box>
    </Box>
  );
}