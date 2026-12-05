import { useT } from '@/i18n';
import { LocationIcon } from '@/assets/icons/cleaner_icon/LocationIcon';
import { PlusIcon } from '@/assets/icons/host_icon/PlusIcon';
import { CalendarView } from '@/components/host/planning/CalendarView';
import { ListView } from '@/components/host/planning/ListView';
import { CustomButton } from '@/components/shared/CustomButton';
import SectionTitle from '@/components/shared/SectionTitle';
import { Body7, Caption3 } from '@/components/typo/Typography';
import { Colors } from '@/constants/theme';
import { accommodationPhoto, toCalendarEvents, toListEvents } from '@/lib/mappers';
import { useGetAccommodationByIdQuery } from '@/redux/services/accommodationApi';
import {
    useGetCalendarListQuery,
    useGetCalendarMonthQuery,
    useGetConnectionsQuery,
} from '@/redux/services/calendarApi';
import { AppImage } from '@/components/shared/AppImage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hp, wp } from '../../../../utils/responsiveDevice';

type Tab = 'calendrier' | 'liste';

export default function CalendarScreen() {
    const t = useT();
    const router = useRouter();
    const { propertyId } = useLocalSearchParams<{ propertyId: string }>();
    const [tab, setTab] = useState<Tab>('calendrier');

    const now = new Date();
    const [cursor, setCursor] = useState({
        year: now.getFullYear(),
        month: now.getMonth() + 1, // the API is 1-12
    });

    const { data: accommodation } = useGetAccommodationByIdQuery(propertyId, {
        skip: !propertyId,
    });
    // "Has data" means at least one iCal feed is connected — that is what the
    // empty state in both views is really asking about.
    const { data: connections } = useGetConnectionsQuery(propertyId, {
        skip: !propertyId,
    });
    const { data: monthData } = useGetCalendarMonthQuery(
        { accommodationId: propertyId, ...cursor },
        { skip: !propertyId },
    );
    const { data: listData } = useGetCalendarListQuery(
        { accommodationId: propertyId, ...cursor },
        { skip: !propertyId || tab !== 'liste' },
    );

    const property = useMemo(
        () => ({
            id: accommodation?._id ?? propertyId,
            name: accommodation?.name ?? '',
            location: accommodation?.city || accommodation?.address || '',
            image: accommodationPhoto(accommodation),
            hasCalendarData:
                (connections ?? []).length > 0 ||
                (monthData?.schedules ?? []).length > 0 ||
                (monthData?.bookings ?? []).length > 0,
        }),
        [accommodation, connections, monthData, propertyId],
    );

    // Red reminder until an iCal link exists; neutral while still loading so
    // it never flashes red on a connected property.
    const icalState: 'loading' | 'missing' | 'connected' =
        connections === undefined ? 'loading' : connections.length > 0 ? 'connected' : 'missing';

    const calendarEvents = useMemo(() => toCalendarEvents(monthData), [monthData]);
    const listEvents = useMemo(() => toListEvents(listData), [listData]);

    const handleConnectCalendar = () => {
        router.push({
            pathname: '/host/planning/connect_calendar',
            params: { propertyId: property.id },
        } as any);
    };

    return (
        <SafeAreaView style={styles.safe}>
            <SectionTitle title={t("Calendar")} />

            <View style={styles.content}>
                {/* Property card */}
                <View style={styles.propertyCard}>
                    <AppImage source={property.image} style={styles.thumb} contentFit="cover" />
                    <View style={styles.propertyInfo}>
                        <Body7 color={Colors.PRIMARY_TEXT} numberOfLines={1}>
                            {property.name}
                        </Body7>
                        <View style={styles.row}>
                            <LocationIcon size={16} color={Colors.TEXT_COLOR} />
                            <Caption3 color={Colors.TEXT_COLOR} numberOfLines={1}>{property.location}</Caption3>
                        </View>
                    </View>
                    <Pressable
                        style={[
                            styles.calendarsBtn,
                            icalState === 'missing' && styles.icalBtnMissing,
                        ]}
                        onPress={handleConnectCalendar}
                        accessibilityRole="button"
                        accessibilityLabel={
                            icalState === 'missing'
                                ? t('iCal – not connected')
                                : icalState === 'connected'
                                  ? t('iCal – connected')
                                  : 'iCal'
                        }
                    >
                        {icalState === 'missing' && <View style={styles.icalDot} />}
                        <Caption3
                            color={icalState === 'missing' ? Colors.COLOR_DANGER : Colors.PRIMARY_TEXT}
                            style={{ fontFamily: 'Poppins_600SemiBold' }}
                        >
                            {icalState === 'connected' ? '✓ iCal' : 'iCal'}
                        </Caption3>
                    </Pressable>
                </View>

                {/* Tab toggle */}
                <View style={styles.tabWrapper}>
                    {(['calendrier', 'liste'] as Tab[]).map((option) => (
                        <Pressable
                            key={option}
                            style={[styles.tabBtn, tab === option && styles.tabBtnActive]}
                            onPress={() => setTab(option)}
                        >
                            <Caption3
                                color={tab === option ? '#0088FF' : Colors.TEXT_COLOR}
                                style={tab === option ? { fontFamily: 'Poppins_600SemiBold' } : {}}
                            >
                                {option === 'calendrier' ? t('Calendar') : t('List')}
                            </Caption3>
                        </Pressable>
                    ))}
                </View>

                {/* Tab content */}
                <View style={styles.tabContent}>
                    {tab === 'calendrier' ? (
                        <CalendarView
                            onConnectCalendar={handleConnectCalendar}
                            hasData={property.hasCalendarData}
                            events={calendarEvents}
                            monthData={monthData}
                            currentYear={cursor.year}
                            currentMonth={cursor.month - 1}
                            accommodationId={property.id}
                            onMonthChange={(year, month) =>
                                setCursor({ year, month: month + 1 })
                            }
                        />
                    ) : (
                        <ListView
                            onConnectCalendar={handleConnectCalendar}
                            hasData={property.hasCalendarData}
                            events={listEvents}
                            accommodationId={property.id}
                        />
                    )}
                </View>
            </View>

            {/* Add a Manual Cleaning button */}
            <View style={styles.footer}>
                <CustomButton
                    title={t('Add a Manual Cleaning')}
                    onPress={() =>
                        router.push({
                            pathname: '/host/home/schedule_cleaning',
                            params: { accommodationId: property.id },
                        } as any)
                    }
                    width="100%"
                    backgroundColor="#0088FF"
                    color="#fff"
                    borderRadius={wp(8)}
                    height={hp(52)}
                    icon={<PlusIcon color='#fff' />}
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: Colors.APP_BACKGROUND,
        paddingHorizontal: wp(20),
    },
    content: {
        flex: 1,
        marginTop: hp(16),
    },
    propertyCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: wp(10),
        marginBottom: hp(14),
    },
    thumb: { width: wp(90), height: hp(65), borderRadius: wp(10) },
    propertyInfo: { flex: 1, gap: hp(3) },
    row: { flexDirection: 'row', alignItems: 'center', gap: wp(4) },
    calendarsBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: wp(6),
        paddingHorizontal: wp(14),
        paddingVertical: hp(8),
        borderRadius: wp(10),
        borderWidth: 1,
        borderColor: Colors.BORDER_COLOR,
        backgroundColor: Colors.INPUT_BACKGROUND,
    },
    icalBtnMissing: {
        borderColor: Colors.COLOR_DANGER,
        backgroundColor: '#FF383C0F',
    },
    icalDot: {
        width: wp(7),
        height: wp(7),
        borderRadius: wp(4),
        backgroundColor: Colors.COLOR_DANGER,
    },
    tabWrapper: {
        flexDirection: 'row',
        borderRadius: wp(12),
        padding: wp(4),
        marginBottom: hp(14),
        gap: wp(8),
    },
    tabBtn: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: hp(10),
        borderRadius: wp(10),
        backgroundColor: Colors.INPUT_BACKGROUND,
    },
    tabBtnActive: {
        backgroundColor: '#EEF4FF',
    },
    tabContent: { flex: 1 },
    footer: {
        paddingVertical: hp(12),
        backgroundColor: Colors.APP_BACKGROUND,
    },
});