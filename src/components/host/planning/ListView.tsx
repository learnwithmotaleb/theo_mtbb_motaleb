import { useT } from '@/i18n';
import { RightAngleIcon } from '@/assets/icons/common_icon/RightAngleIcon';
import { AirBnbIcon } from '@/assets/icons/host_icon/AirBnbIcon';
import { BookingIcon } from '@/assets/icons/host_icon/BookingIcon';
import { LinkIcon } from '@/assets/icons/host_icon/LinkIcon';
import { PlusIcon } from '@/assets/icons/host_icon/PlusIcon';
import { RightArrowIcon } from '@/assets/icons/host_icon/RightArrowIcon';
import { CancelScheduleModal } from '@/components/host/planning/CancelScheduleModal';
import { CustomButton } from '@/components/shared/CustomButton';
import { Caption3, Caption4 } from '@/components/typo/Typography';
import { Colors } from '@/constants/theme';
import { ListEvent, PLATFORM_COLORS } from '@/types/planningTypes';
import { AppImage } from '@/components/shared/AppImage';
import { showToast } from '@/components/shared/Toast';
import { getApiErrorMessage } from '@/lib/apiError';
import { toDateKey } from '@/lib/datetime';
import { useDeleteScheduleMutation } from '@/redux/services/scheduleApi';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { hp, wp } from '../../../../utils/responsiveDevice';

// FIX 3: platform colored bg + white circle + icon
function PlatformIcon({ platform }: { platform: string }) {
    return (
        <View style={[
            styles.platformIconWrapper,
            { backgroundColor: PLATFORM_COLORS[platform as keyof typeof PLATFORM_COLORS] + '20' }
        ]}>
            {/* white circle behind icon */}
            <View style={styles.iconCircle}>
                {platform === 'airbnb' ? (
                    <AirBnbIcon size={16} />
                ) : platform === 'booking' ? (
                    <BookingIcon size={16} />
                ) : (
                    <Caption3 color={Colors.TEXT_COLOR}>{platform[0].toUpperCase()}</Caption3>
                )}
            </View>
        </View>
    );
}

export function ListView({
    onConnectCalendar,
    hasData,
    events = [],
    accommodationId,
}: {
    onConnectCalendar: () => void;
    hasData: boolean;
    /** The property on screen, so "+" schedules a cleaning for it. */
    accommodationId?: string;
    /** Bookings paired with their cleanings for the month being shown. */
    events?: ListEvent[];
}) {
    const t = useT();
    const router = useRouter();
    const [cancelVisible, setCancelVisible] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<ListEvent | null>(null);
    const [deleteSchedule, { isLoading: isCancelling }] = useDeleteScheduleMutation();

    const todayKey = toDateKey(new Date());
    const isPastRow = (item: ListEvent) => Boolean(item.cleaningDate && item.cleaningDate < todayKey);

    // Opens the scheduling page with the guest's check-out day preselected.
    // A past check-out can no longer receive a cleaning.
    const scheduleFor = (item: ListEvent) => {
        if (isPastRow(item)) {
            showToast(t('This date has passed.'), 'info');
            return;
        }
        router.push({
            pathname: '/host/home/schedule_cleaning',
            params: { accommodationId, ...(item.cleaningDate ? { date: item.cleaningDate } : {}) },
        } as any);
    };

    const handleRowPress = (item: ListEvent) => {
        if (item.scheduleId) {
            // A cleaning exists → offer to cancel it
            setSelectedEvent(item);
            setCancelVisible(true);
        } else {
            // No cleaning yet → navigate to schedule creation
            scheduleFor(item);
        }
    };

    const handleCancelConfirm = async () => {
        if (!selectedEvent?.scheduleId) return;
        try {
            await deleteSchedule(selectedEvent.scheduleId).unwrap();
            showToast(t('Schedule cancelled successfully.'), 'success');
        } catch (err) {
            showToast(getApiErrorMessage(err, t('Could not cancel the schedule.')), 'error');
        } finally {
            setCancelVisible(false);
            setSelectedEvent(null);
        }
    };

    if (!hasData) {
        return (
            <View style={styles.emptyState}>
                <Caption3
                    color={Colors.PRIMARY_TEXT}
                    align="center"
                    style={{ fontFamily: 'Poppins_600SemiBold', marginBottom: hp(8) }}
                >
                    {t("No Calendars Connected")}
                </Caption3>
                <Caption3
                    color={Colors.TEXT_COLOR}
                    align="center"
                    style={{ marginBottom: hp(20) }}
                >
                    {t("Connect your booking calendar to automatically display your reservations")}
                </Caption3>
                {/* <Pressable style={styles.connectBtn} onPress={onConnectCalendar}>
                    <Caption3 color="#fff">⊕  Connect my calendar</Caption3>
                </Pressable> */}
                <CustomButton
                    title={t("Connect my calendar")}
                    onPress={onConnectCalendar}
                    borderRadius={wp(8)}
                    height={hp(50)}
                    width={"70%"}
                    icon={<LinkIcon />}
                />
            </View>
        );
    }

    return (
        <>
            <FlatList
                data={events}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.list}
                renderItem={({ item }) => (
                    <Pressable
                        style={styles.row}
                    onPress={() => handleRowPress(item)}
                    >
                        <PlatformIcon platform={item.platform} />

                        <View style={[
                            styles.leftBorder,
                            { backgroundColor: PLATFORM_COLORS[item.platform] },
                        ]} />

                        <View style={styles.rowContent}>
                            <View style={styles.dateRow}>
                                <Caption4 color={Colors.TEXT_COLOR}>{item.checkIn}</Caption4>
                                <RightArrowIcon />
                                <Caption4 color={Colors.TEXT_COLOR}>{item.checkOut}</Caption4>
                            </View>

                            <View style={styles.cleaningRow}>
                                {item.scheduleId ? (
                                    // A real cleaning exists → show the assigned cleaner's avatar
                                    <AppImage
                                        source={item.cleanerImage}
                                        style={styles.cleanerAvatar}
                                        contentFit="cover"
                                    />
                                ) : isPastRow(item) ? null : (
                                    // No cleaning yet → show + button to schedule one
                                    <Pressable
                                        style={styles.plusCircle}
                                        onPress={() => scheduleFor(item)}
                                    >
                                        <PlusIcon color={Colors.COLOR_ACTIVE} />
                                    </Pressable>
                                )}
                                <View style={{ flex: 1 }}>
                                    <Caption3 color={Colors.PRIMARY_TEXT}>{item.cleaningLabel}</Caption3>
                                    <Caption4 color={Colors.TEXT_COLOR}>{item.cleaningTime}</Caption4>
                                </View>
                                <RightAngleIcon size={22} color={Colors.TEXT_COLOR} />
                            </View>
                        </View>
                    </Pressable>
                )}
            />

            <CancelScheduleModal
                visible={cancelVisible}
                onClose={() => {
                    setCancelVisible(false);
                    setSelectedEvent(null);
                }}
                onConfirm={handleCancelConfirm}
                isLoading={isCancelling}
            />
        </>
    );
}

const styles = StyleSheet.create({
    list: { paddingBottom: hp(20) },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: wp(8),
        paddingVertical: hp(10),
        marginBottom: hp(10),
        backgroundColor: Colors.INPUT_BACKGROUND,
        borderRadius: wp(8),
        paddingHorizontal: wp(7),
    },

    // FIX 3: outer colored bg
    platformIconWrapper: {
        width: wp(40),
        height: wp(40),
        borderRadius: wp(5),
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    // FIX 3: inner white circle
    iconCircle: {
        height: wp(28),
        width: wp(28),
        borderRadius: wp(14),
        backgroundColor: Colors.TEXT_WHITE,
        alignItems: 'center',
        justifyContent: 'center',
    },

    leftBorder: {
        width: wp(3),
        height: '80%',
        borderRadius: wp(2),
        flexShrink: 0,
    },
    rowContent: { flex: 1, gap: hp(4) },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: wp(4) },
    cleaningRow: { flexDirection: 'row', alignItems: 'center', gap: wp(8) },
    cleanerAvatar: { width: wp(28), height: wp(28), borderRadius: wp(14) },
    plusCircle: {
        width: wp(28), height: wp(28), borderRadius: wp(14),
        borderWidth: 1.5, borderColor: Colors.COLOR_ACTIVE,
        alignItems: 'center', justifyContent: 'center',
    },
    emptyState: {
        alignItems: 'center',
        paddingHorizontal: wp(20),
        paddingTop: hp(40),
    },
    connectBtn: {
        backgroundColor: Colors.COLOR_ACTIVE,
        paddingHorizontal: wp(24),
        paddingVertical: hp(14),
        borderRadius: wp(12),
    },
});