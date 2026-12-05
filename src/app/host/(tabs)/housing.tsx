import { SkeletonList } from '@/components/shared/Skeleton';
import { useT } from '@/i18n';
import { LocationIcon } from '@/assets/icons/cleaner_icon/LocationIcon';
import { RightAngleIcon } from '@/assets/icons/common_icon/RightAngleIcon';
import { PlusIcon } from '@/assets/icons/host_icon/PlusIcon';
import { Body2, Caption1, Caption3, Caption4, H2 } from '@/components/typo/Typography';
import { Colors } from '@/constants/theme';
import { useRefresh } from '@/hooks/useRefresh';
import { toHousingItem } from '@/lib/mappers';
import { getApiErrorMessage } from '@/lib/apiError';
import { useGetAccommodationsQuery } from '@/redux/services/accommodationApi';
import { HousingItem } from '@/types/taskStatus';
import { AppImage } from '@/components/shared/AppImage';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo } from 'react';
import { useAppDispatch } from '@/redux/hooks';
import { resetDraft } from '@/redux/slices/accommodationDraftSlice';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hp, wp } from '../../../../utils/responsiveDevice';

function HousingCard({ item }: { item: HousingItem }) {
    const t = useT();
    const router = useRouter();

    const handlePress = () => {
        router.push({
            pathname: '/host/housing/accommodation_details_view' as any,
            params: { id: item.id },
        });
    };

    return (
        <Pressable style={styles.card} onPress={handlePress}>
            {/* Thumbnail */}
            <AppImage source={item.image} style={styles.thumb} contentFit="cover" />

            {/* Info */}
            <View style={styles.info}>
                {/* Title row */}
                <View style={styles.titleRow}>
                    <Caption1
                        color={Colors.PRIMARY_TEXT}
                        style={{ flex: 1 }}
                        numberOfLines={1}
                    >
                        {item.name}
                    </Caption1>
                    <RightAngleIcon size={22} color={Colors.TEXT_COLOR} />
                </View>

                {/* Location */}
                <View style={styles.locationRow}>
                    <LocationIcon size={17} color={Colors.TEXT_COLOR} />
                    <Caption4 color={Colors.TEXT_COLOR}>{item.location}</Caption4>
                </View>

                {/* Cleaners or empty */}
                {item.cleaners.length > 0 ? (
                    <View style={styles.cleaners}>
                        {item.cleaners.map((c) => (
                            <View key={c.id} style={styles.cleanerRow}>
                                <AppImage
                                    source={c.image}
                                    style={styles.avatar}
                                    contentFit="cover"
                                />
                                <View style={{ flex: 1 }}>
                                    <Caption3 color={Colors.PRIMARY_TEXT}>{c.name}</Caption3>
                                    {/* A pending invitation is not an active cleaner yet. */}
                                    {c.status === 'pending' ? (
                                        <Caption4 color={Colors.COLOR_ORANGE}>
                                            {t("Invitation sent – waiting for acceptance")}
                                        </Caption4>
                                    ) : (
                                        <Caption4 color={Colors.COLOR_ACTIVE}>
                                            {t("Assigned")}
                                        </Caption4>
                                    )}
                                </View>
                            </View>
                        ))}
                    </View>
                ) : (
                    <Caption4 color={Colors.TEXT_COLOR} style={{ marginTop: hp(6) }}>
                        {t("No Cleaner Assigned")}
                    </Caption4>
                )}
            </View>
        </Pressable>
    );
}

export default function HousingScreen() {
    const t = useT();
    const router = useRouter();
    const dispatch = useAppDispatch();

    // Show ALL accommodations regardless of cleaner assignment or calendar
    // connection status — every property must always appear here.
    const { data, isLoading, isError, error, refetch } = useGetAccommodationsQuery(
        { page: 1, limit: 50 },
        { refetchOnMountOrArgChange: true },
    );
    const { refreshing, onRefresh } = useRefresh([refetch]);

    // A cleaner accepting an invitation happens on another device, so the
    // list refreshes whenever the tab comes back into view.
    useFocusEffect(
        useCallback(() => {
            refetch();
        }, [refetch]),
    );

    const housing = useMemo(() => {
        const list = Array.isArray(data)
            ? data
            : Array.isArray(data?.data)
            ? data.data
            : (data as any)?.accommodations ?? [];
        return list.map(toHousingItem);
    }, [data]);

    return (
        <SafeAreaView style={styles.safe}>
            {/* Header */}
            <View style={styles.header}>
                <H2 color={Colors.PRIMARY_TEXT}>{t("Housing")}</H2>
                <Pressable
                    style={styles.plusBtn}
                    onPress={() => {
                        // A new property starts blank, never with the answers
                        // of a wizard that was left half-way.
                        dispatch(resetDraft());
                        router.push('/host/housing/general_information' as any);
                    }}
                >
                    {/* SVG, not a "+" character: a font glyph carries ascent/descent
                        padding and never sits exactly in the middle. */}
                    <PlusIcon size={wp(22)} color={Colors.PRIMARY_TEXT} />
                </Pressable>
            </View>

            <View style={styles.content}>
                <FlatList
                    data={housing}
                    keyExtractor={(item) => item.id}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                    ListEmptyComponent={
                        isLoading ? (
                            <SkeletonList count={3} />
                        ) : isError ? (
                            // A failed request is not "no property": saying so
                            // made hosts think their property was lost.
                            <View style={styles.errorBox}>
                                <Caption1 color={Colors.PRIMARY_TEXT}>
                                    {t("Your properties could not be loaded.")}
                                </Caption1>
                                <Caption3 color={Colors.TEXT_COLOR} style={{ marginTop: hp(4) }}>
                                    {getApiErrorMessage(error, t("Check your connection and try again."))}
                                </Caption3>
                                <Pressable onPress={() => refetch()} style={styles.retryBtn} hitSlop={8}>
                                    <Caption1 color={Colors.BRAND_PRIMARY}>{t("Try again")}</Caption1>
                                </Pressable>
                            </View>
                        ) : (
                            <Caption3 color={Colors.TEXT_COLOR}>
                                {t("No accommodation yet — tap + to add your first one.")}
                            </Caption3>
                        )
                    }
                    ListHeaderComponent={
                        <>
                            <Body2
                                color={Colors.PRIMARY_TEXT}
                                style={{ marginBottom: hp(4) }}
                            >
                                {t("My Accommodations")}
                            </Body2>
                            <Caption3
                                color={Colors.TEXT_COLOR}
                                style={{ marginBottom: hp(20) }}
                            >
                                {t("Manage your accommodations and the assigned cleaning staff.")}
                            </Caption3>
                        </>
                    }
                    renderItem={({ item }) => <HousingCard item={item} />}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.list}
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.APP_BACKGROUND },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: wp(20),
        paddingVertical: hp(20),
    },
    errorBox: {
        padding: wp(14),
        borderRadius: wp(12),
        backgroundColor: '#FF383C14',
        borderWidth: 1,
        borderColor: '#FF383C40',
    },
    retryBtn: { marginTop: hp(10), alignSelf: 'flex-start' },
    plusBtn: {
        width: wp(40),
        height: wp(40),
        borderRadius: wp(20),
        borderWidth: 1,
        borderColor: Colors.BORDER_COLOR,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.INPUT_BACKGROUND,
    },
    content: { flex: 1, paddingHorizontal: wp(20) },
    list: { paddingBottom: hp(120) },
    card: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: hp(16),
        backgroundColor: Colors.INPUT_BACKGROUND,
        borderRadius: wp(10),
        marginBottom: hp(8),
        gap: wp(14),
    },
    thumb: {
        width: wp(120),
        height: hp(160),
        borderRadius: wp(10),
        flexShrink: 0,
    },
    info: { flex: 1 },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: wp(4),
        marginBottom: hp(4),
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: wp(4),
        marginBottom: hp(8),
    },
    cleaners: { gap: hp(6) },
    cleanerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: wp(8),
    },
    avatar: {
        width: wp(28),
        height: wp(28),
        borderRadius: wp(14),
    },
});