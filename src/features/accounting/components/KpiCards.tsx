import type React from 'react';
import { Box, Paper, Typography, Skeleton } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import SavingsIcon from '@mui/icons-material/Savings';
import { useTranslation } from "react-i18next";
import { tk } from "@/i18n/marker";

interface KpiData {
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    outstandingDebt: number;
    outstandingBilled?: number;
    outstandingRunning?: number;
    /** false: no expense is written down for these dates. */
    expensesEntered?: boolean;
}

interface KpiCardsProps {
    data?: KpiData;
    isLoading: boolean;
    currency?: string;
}

const fmt = (v: number, currency = 'Rs.') =>
    `${currency} ${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

type CardKey = 'totalRevenue' | 'totalExpenses' | 'netProfit' | 'outstandingDebt';

const cards: { key: CardKey; label: string; icon: React.ReactNode; color: string; bgColor: string; dynamic?: boolean }[] = [
    {
        key: 'totalRevenue',
        label: tk("dashboard.simple.moneyIn"),
        icon: <AccountBalanceWalletIcon sx={{ fontSize: 18 }} />,
        color: '#16a34a',
        bgColor: '#f0fdf4',
    },
    {
        key: 'totalExpenses',
        label: tk("accounting.KpiCards.totalExpenses"),
        icon: <ReceiptLongIcon sx={{ fontSize: 18 }} />,
        color: '#dc2626',
        bgColor: '#fef2f2',
    },
    {
        key: 'netProfit',
        label: tk("dashboard.simple.left"),
        icon: <SavingsIcon sx={{ fontSize: 18 }} />,
        color: '#7c3aed',
        bgColor: '#faf5ff',
        dynamic: true,
    },
    {
        key: 'outstandingDebt',
        label: tk("dashboard.simple.theyOwe"),
        icon: <WarningAmberIcon sx={{ fontSize: 18 }} />,
        color: '#ea580c',
        bgColor: '#fff7ed',
    },
];

export default function KpiCards({ data, isLoading, currency = 'Rs.' }: KpiCardsProps) {
    const { t } = useTranslation();
    // Without expenses the profit is not known, so no number is shown for it.
    const unknown = data?.expensesEntered === false;
    return (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 2 }}>
            {cards.map((card) => {
                const value = data?.[card.key] ?? 0;
                const hidden = unknown && (card.key === 'totalExpenses' || card.key === 'netProfit');
                const detail =
                    card.key === 'outstandingDebt' && data?.outstandingRunning
                        ? `${t("dashboard.simple.billed")} ${fmt(data.outstandingBilled ?? 0, currency)} · ${t("dashboard.simple.running")} ${fmt(data.outstandingRunning, currency)}`
                        : null;
                const dynamicColor = hidden ? '#475569' : card.dynamic ? (value >= 0 ? '#16a34a' : '#dc2626') : card.color;
                const dynamicBg = hidden ? '#f1f5f9' : card.dynamic ? (value >= 0 ? '#f0fdf4' : '#fef2f2') : card.bgColor;

                return (
                    <Paper
                        key={card.key}
                        elevation={0}
                        sx={{
                            p: 2.5,
                            border: '1px solid #e2e8f0',
                            borderRadius: 2.5,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 1,
                            transition: 'all 0.2s',
                            '&:hover': { borderColor: dynamicColor, boxShadow: `0 0 0 1px ${dynamicColor}20` },
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.65rem' }}>
                                {t(card.label)}
                            </Typography>
                            <Box sx={{
                                width: 32, height: 32, borderRadius: 1.5,
                                bgcolor: dynamicBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: dynamicColor,
                            }}>
                                {card.dynamic && !hidden ? (value >= 0 ? <TrendingUpIcon sx={{ fontSize: 18 }} /> : <TrendingDownIcon sx={{ fontSize: 18 }} />) : card.icon}
                            </Box>
                        </Box>
                        {isLoading ? (
                            <Skeleton variant="text" width="70%" height={36} />
                        ) : hidden ? (
                            <Typography variant="body1" fontWeight={700} color="text.secondary" sx={{ lineHeight: 1.4 }}>
                                {t(card.key === 'totalExpenses' ? "accounting.KpiCards.notEntered" : "accounting.KpiCards.needsExpenses")}
                            </Typography>
                        ) : (
                            <Typography variant="h5" fontWeight={800} sx={{ color: dynamicColor, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>
                                {fmt(value, currency)}
                            </Typography>
                        )}
                        {!isLoading && detail && (
                            <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                                {detail}
                            </Typography>
                        )}
                    </Paper>
                );
            })}
        </Box>
    );
}
