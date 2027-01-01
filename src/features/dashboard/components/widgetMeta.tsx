import type { ReactNode } from "react";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import BarChartIcon from "@mui/icons-material/BarChart";
import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import HotelOutlinedIcon from "@mui/icons-material/HotelOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import PrecisionManufacturingOutlinedIcon from "@mui/icons-material/PrecisionManufacturingOutlined";
import SavingsOutlinedIcon from "@mui/icons-material/SavingsOutlined";
import { Icon } from "@/components/ui/pictures";

/** Our own picture and short name for every card; the server's name is only a fallback. */
export const WIDGET_META: Record<string, { title: string; icon: ReactNode }> = {
  revenue_kpi: { title: "dashboard.simple.moneyIn", icon: <Icon name="drawerIn" size={22} /> },
  net_profit_kpi: { title: "dashboard.simple.left", icon: <SavingsOutlinedIcon /> },
  outstanding_debt_kpi: { title: "dashboard.simple.theyOwe", icon: <Icon name="cash" size={22} /> },
  active_rentals_kpi: { title: "dashboard.simple.billsOpen", icon: <Icon name="list" size={22} /> },
  revenue_trend_chart: { title: "dashboard.simple.daily", icon: <BarChartIcon /> },
  expense_trend_chart: { title: "dashboard.simple.dailyOut", icon: <Icon name="drawerOut" size={22} /> },
  utilization_sparkline: { title: "dashboard.simple.working", icon: <PrecisionManufacturingOutlinedIcon /> },
  returns_today: { title: "dashboard.simple.comingBack", icon: <EventAvailableOutlinedIcon /> },
  maintenance_queue: { title: "dashboard.simple.broken", icon: <BuildOutlinedIcon /> },
  category_revenue: { title: "dashboard.simple.earns", icon: <CategoryOutlinedIcon /> },
  top_earning_machines: { title: "dashboard.simple.best", icon: <EmojiEventsOutlinedIcon /> },
  idle_machines: { title: "dashboard.simple.sleeping", icon: <HotelOutlinedIcon /> },
  open_money: { title: "dashboard.simple.owed", icon: <AccountBalanceWalletOutlinedIcon /> },
  open_returns: { title: "dashboard.simple.stillOut", icon: <Inventory2OutlinedIcon /> },
};
