import { useFormat } from '@/lib/useFormat';
import { SkeletonList, SkeletonStats } from '@/components/shared/Skeleton';
import { useT } from '@/i18n';
import { Colors } from '@/constants/theme';
import { useRefresh } from '@/hooks/useRefresh';
import { TONE_COLORS, type Tone } from '@/lib/hostTracking';
import { personName } from '@/lib/mappers';
import { fromCents } from '@/lib/pricing';
import { useGetHostSchedulesQuery } from '@/redux/services/scheduleApi';
import type { CleaningSchedule } from '@/redux/types';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fp, hp, wp } from '../../../../utils/responsiveDevice';

import SectionTitle from '@/components/shared/SectionTitle';
import { Body1, Body4, Caption1, Caption2, Caption3 } from '@/components/typo/Typography';

import { MoneyBagIcon } from '@/assets/icons/common_icon/MoneyBagIcon';
import { SearchIcon } from '@/assets/icons/common_icon/SearchIcon';
import { CleaningBroomIcon } from '@/assets/icons/host_icon/CleaningBroomIcon';
import { InvoiceEuroIcon } from '@/assets/icons/host_icon/InvoiceEuroIcon';
import { InvoiceIcon } from '@/assets/icons/host_icon/InvoiceIcon';

/*
 * « Mes ménages passés » — every cleaning the host validated.
 *
 * Built from the cleanings themselves (status `completed` = proof validated),
 * not from Stripe payment records: a cleaning paid off-app, or not paid yet,
 * has no card payment, so the old payment-based page showed nothing for it.
 * The list shares the 'Schedule' cache tag, so validating a cleaning
 * refreshes this page automatically.
 */

/** How the host settled a cleaning. */
type PayGroup = 'in_app' | 'off_app' | 'unpaid' | 'refunded';

const FILTERS: { key: PayGroup | 'all'; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'in_app', label: 'Paid in the app' },
    { key: 'off_app', label: 'Paid outside the app' },
    { key: 'unpaid', label: 'Not paid' },
];

const PAY_META: Record<CleaningSchedule['paymentStatus'], { group: PayGroup; label: string; tone: Tone }> = {
    paid_held: { group: 'in_app', label: 'Paid in the app', tone: 'success' },
    released: { group: 'in_app', label: 'Paid in the app', tone: 'success' },
    paid_handcash: { group: 'off_app', label: 'Paid outside the app', tone: 'action' },
    handcash_pending: { group: 'unpaid', label: 'Off-app payment to confirm', tone: 'waiting' },
    unpaid: { group: 'unpaid', label: 'Not paid', tone: 'danger' },
    refunded: { group: 'refunded', label: 'Refunded', tone: 'muted' },
};

/** Enough for a host's whole history in one request. */
const PAGE_SIZE = 100;

type Row = {
    id: string;
    dateKey: string;
    date: string;
    property: string;
    cleaner: string;
    /** In the currency's main unit (euros), or null when no price is known. */
    cost: number | null;
    currency: string;
    group: PayGroup;
    payLabel: string;
    tone: Tone;
};

/**
 * What the cleaning cost the host: the amount actually charged by card
 * (service fee included) when it went through the app, else the cleaner's
 * agreed rate for this accommodation.
 */
const costOf = (s: CleaningSchedule): { cost: number | null; currency: string } => {
    const paidByCard = ['paid_held', 'released', 'refunded'].includes(s.paymentStatus);
    if (paidByCard && s.latestPayment?.amount != null) {
        return { cost: fromCents(s.latestPayment.amount), currency: s.latestPayment.currency || 'EUR' };
    }
    const assignment = (typeof s.assignment === 'object' ? s.assignment : null) as any;
    const accommodation = (typeof s.accommodation === 'object' ? s.accommodation : null) as any;
    const rate = Number(assignment?.pricePerCleaning ?? accommodation?.cleaningRate);
    return { cost: Number.isFinite(rate) && rate > 0 ? rate : null, currency: 'EUR' };
};

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <View style={styles.statCard}>
            <View style={styles.statIcon}>{icon}</View>
            <Caption3 color={Colors.TEXT_COLOR} style={styles.statLabel} numberOfLines={2}>
                {label}
            </Caption3>
            <Body1 color={Colors.SECONDARY_TEXT}>{value}</Body1>
        </View>
    );
}

// ── Cleaning row ──────────────────────────────────────────────────────────────
function CleaningRow({ item, amount, payLabel, onPress }: {
    item: Row;
    amount: string;
    payLabel: string;
    onPress: () => void;
}) {
    const tone = TONE_COLORS[item.tone];
    return (
        <Pressable style={styles.row} onPress={onPress}>
            <View style={styles.rowInfo}>
                <Caption3 color={Colors.TEXT_COLOR}>{item.date}</Caption3>
                <Caption1 color={Colors.PRIMARY_TEXT} numberOfLines={1}>
                    {item.property}
                </Caption1>
                <Caption3 color={Colors.TEXT_COLOR} numberOfLines={1}>
                    {item.cleaner}
                </Caption3>
            </View>
            <View style={styles.rowRight}>
                <Caption1 color={Colors.PRIMARY_TEXT}>{amount}</Caption1>
                <View style={[styles.badge, { backgroundColor: tone.bg }]}>
                    <Caption3 color={tone.fg} numberOfLines={1}>
                        {payLabel}
                    </Caption3>
                </View>
            </View>
        </Pressable>
    );
}

// ── Screen ────────────────────────────────────────────────────────────────────
export default function PastCleaningScreen() {
    const t = useT();
    const { formatDate, formatMoney } = useFormat();
    const router = useRouter();
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<PayGroup | 'all'>('all');

    const { data, isLoading, isError, refetch } = useGetHostSchedulesQuery(
        { status: 'completed', order: 'desc', page: 1, limit: PAGE_SIZE },
        { refetchOnFocus: true, refetchOnMountOrArgChange: true },
    );
    const { refreshing, onRefresh } = useRefresh([refetch]);

    const rows = useMemo<Row[]>(
        () =>
            (data?.data ?? [])
                .map((s) => {
                    const meta = PAY_META[s.paymentStatus] ?? PAY_META.unpaid;
                    const accommodation = (typeof s.accommodation === 'object' ? s.accommodation : null) as any;
                    return {
                        id: s._id,
                        dateKey: String(s.date ?? ''),
                        date: formatDate(s.date, { day: 'numeric', month: 'long', year: 'numeric' }),
                        property: accommodation?.name ?? '',
                        cleaner: personName(s.cleaner as any, ''),
                        ...costOf(s),
                        group: meta.group,
                        payLabel: meta.label,
                        tone: meta.tone,
                    };
                })
                .sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
        [data, formatDate],
    );

    // Totals over every validated cleaning (not just the filtered view).
    const stats = useMemo(() => {
        const sum = (group: PayGroup) =>
            rows.filter((r) => r.group === group).reduce((acc, r) => acc + (r.cost ?? 0), 0);
        const inApp = sum('in_app');
        const offApp = sum('off_app');
        const unpaid = sum('unpaid');
        return {
            count: data?.meta?.total ?? rows.length,
            total: inApp + offApp + unpaid,
            paid: inApp + offApp,
            unpaid,
            byGroup: {
                all: rows.length,
                in_app: rows.filter((r) => r.group === 'in_app').length,
                off_app: rows.filter((r) => r.group === 'off_app').length,
                unpaid: rows.filter((r) => r.group === 'unpaid').length,
            } as Record<PayGroup | 'all', number>,
        };
    }, [rows, data]);

    const visible = useMemo(() => {
        const needle = search.trim().toLowerCase();
        return rows.filter(
            (r) =>
                (filter === 'all' || r.group === filter) &&
                (!needle ||
                    r.property.toLowerCase().includes(needle) ||
                    r.cleaner.toLowerCase().includes(needle)),
        );
    }, [rows, filter, search]);

    const openCleaning = (id: string) =>
        router.push({ pathname: '/host/home/task_status', params: { taskId: id, kind: 'schedule' } } as any);

    const loading = isLoading && !data;
    const loadedAll = !data?.meta || rows.length >= data.meta.total;

    return (
        <SafeAreaView style={styles.safe}>
            <SectionTitle title={t('My Past Cleaning')} />

            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {/* ── Summary ── */}
                <Body4 color={Colors.SECONDARY_TEXT} style={styles.sectionTitle}>
                    {t('Summary')}
                </Body4>
                {loading ? (
                    <SkeletonStats />
                ) : (
                    <View style={styles.statsGrid}>
                        <StatCard
                            icon={<CleaningBroomIcon size={28} color={Colors.STATUS_COLOR} />}
                            label={t('Cleaning Performed')}
                            value={String(stats.count)}
                        />
                        <StatCard
                            icon={<MoneyBagIcon size={28} color={Colors.STATUS_COLOR} />}
                            label={t('Total cost')}
                            value={formatMoney(stats.total, 'EUR')}
                        />
                        <StatCard
                            icon={<InvoiceIcon size={28} color={Colors.STATUS_COLOR} />}
                            label={t('Already paid')}
                            value={formatMoney(stats.paid, 'EUR')}
                        />
                        <StatCard
                            icon={<InvoiceEuroIcon size={28} color={Colors.STATUS_COLOR} />}
                            label={t('Left to pay')}
                            value={formatMoney(stats.unpaid, 'EUR')}
                        />
                    </View>
                )}

                {/* ── History ── */}
                <Body4 color={Colors.SECONDARY_TEXT} style={styles.sectionTitle}>
                    {t('Service History')}
                </Body4>

                <View style={styles.searchBox}>
                    <SearchIcon size={18} color={'#5D5F5F'} />
                    <TextInput
                        style={styles.searchInput}
                        value={search}
                        onChangeText={setSearch}
                        placeholder={t('Search...')}
                        placeholderTextColor={'#5D5F5F'}
                    />
                </View>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chips}
                    style={styles.chipsWrap}
                >
                    {FILTERS.map((f) => {
                        const active = f.key === filter;
                        return (
                            <Pressable
                                key={f.key}
                                onPress={() => setFilter(f.key)}
                                style={[styles.chip, active && styles.chipActive]}
                            >
                                <Caption2 color={active ? '#FFFFFF' : Colors.PRIMARY_TEXT}>
                                    {`${t(f.label)} (${stats.byGroup[f.key] ?? 0})`}
                                </Caption2>
                            </Pressable>
                        );
                    })}
                </ScrollView>

                {loading ? (
                    <SkeletonList count={4} variant="row" />
                ) : isError ? (
                    <View style={styles.emptyBox}>
                        <Caption1 color={Colors.PRIMARY_TEXT}>{t('Could not load this list.')}</Caption1>
                        <Pressable onPress={() => refetch()} hitSlop={8} style={{ marginTop: hp(8) }}>
                            <Caption1 color={Colors.BRAND_PRIMARY}>{t('Try again')}</Caption1>
                        </Pressable>
                    </View>
                ) : visible.length === 0 ? (
                    <View style={styles.emptyBox}>
                        <Caption3 color={Colors.TEXT_COLOR} style={{ textAlign: 'center' }}>
                            {rows.length === 0
                                ? t('Your validated cleanings will appear here.')
                                : t('No cleaning matches this filter.')}
                        </Caption3>
                    </View>
                ) : (
                    <View style={styles.listCard}>
                        {visible.map((item, i) => (
                            <View key={item.id}>
                                {i > 0 && <View style={styles.divider} />}
                                <CleaningRow
                                    item={item}
                                    amount={item.cost != null ? formatMoney(item.cost, item.currency) : '—'}
                                    payLabel={t(item.payLabel)}
                                    onPress={() => openCleaning(item.id)}
                                />
                            </View>
                        ))}
                    </View>
                )}

                {!loadedAll && (
                    <Caption3 color={Colors.TEXT_COLOR} style={styles.note}>
                        {t('Showing the latest {n} cleanings.', { n: rows.length })}
                    </Caption3>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: Colors.APP_BACKGROUND,
        paddingHorizontal: wp(20),
    },
    scroll: {
        paddingTop: hp(20),
        paddingBottom: hp(32),
    },
    sectionTitle: {
        marginBottom: hp(12),
    },

    // ── Stats grid ────────────────────────────────────────────────────────────
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: hp(16),
    },
    statCard: {
        width: '49%',
        backgroundColor: Colors.INPUT_BACKGROUND,
        borderRadius: wp(14),
        padding: wp(16),
        marginBottom: hp(8),
        alignItems: 'center',
        gap: hp(4),
    },
    statIcon: {
        width: wp(44),
        height: wp(44),
        borderRadius: wp(10),
        backgroundColor: Colors.STATUS_COLOR_OPACITY,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: hp(4),
    },
    statLabel: {
        marginVertical: hp(3),
        textAlign: 'center',
    },

    // ── History ───────────────────────────────────────────────────────────────
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: wp(8),
        backgroundColor: Colors.INPUT_BACKGROUND,
        borderRadius: wp(12),
        borderWidth: 1,
        borderColor: Colors.BORDER_COLOR,
        paddingHorizontal: wp(14),
        height: hp(46),
        marginBottom: hp(12),
    },
    searchInput: {
        flex: 1,
        color: Colors.PRIMARY_TEXT,
        fontFamily: 'Poppins_400Regular',
        fontSize: fp(14),
    },
    chipsWrap: {
        flexGrow: 0,
        marginBottom: hp(14),
    },
    chips: {
        gap: wp(8),
    },
    chip: {
        paddingHorizontal: wp(14),
        paddingVertical: hp(8),
        borderRadius: wp(20),
        borderWidth: 1,
        borderColor: Colors.BORDER_COLOR,
        backgroundColor: Colors.INPUT_BACKGROUND,
    },
    chipActive: {
        backgroundColor: Colors.PRIMARY_TEXT,
        borderColor: Colors.PRIMARY_TEXT,
    },
    listCard: {
        backgroundColor: Colors.INPUT_BACKGROUND,
        borderRadius: wp(14),
        marginBottom: hp(16),
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: wp(16),
        paddingVertical: hp(14),
        gap: wp(10),
    },
    rowInfo: {
        flex: 1,
        minWidth: 0,
        gap: hp(3),
    },
    rowRight: {
        alignItems: 'flex-end',
        gap: hp(6),
        maxWidth: '50%',
    },
    badge: {
        paddingHorizontal: wp(8),
        paddingVertical: hp(3),
        borderRadius: wp(10),
    },
    divider: {
        height: 1,
        backgroundColor: Colors.BORDER_COLOR,
        marginHorizontal: wp(16),
    },
    emptyBox: {
        backgroundColor: Colors.INPUT_BACKGROUND,
        borderRadius: wp(14),
        padding: wp(20),
        alignItems: 'center',
        marginBottom: hp(16),
    },
    note: {
        textAlign: 'center',
    },
});
