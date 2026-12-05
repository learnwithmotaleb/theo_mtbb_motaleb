import { useT } from '@/i18n';
import { MenuIcon } from "@/assets/icons/cleaner_icon/MenuIcon";
import { RequestIcon } from "@/assets/icons/cleaner_icon/RequestIcon";
import { HomeIcon } from "@/assets/icons/host_icon/HomeIcon";
import { MessageIcon } from "@/assets/icons/host_icon/MessageIcon";
import { PlanningIcon } from "@/assets/icons/host_icon/PlanningIcon";
import { usePendingRequestCount } from '@/redux/services/assignmentApi';
import { usePendingScheduleCount } from '@/redux/services/scheduleApi';
import { useScheduleLiveUpdates } from '@/hooks/useScheduleLiveUpdates';
import { cleanerNeedsOnboarding } from '@/hooks/useSession';
import { useAppSelector } from '@/redux/hooks';
import { Redirect, Tabs } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { hp, wp } from "../../../../utils/responsiveDevice";

const TabIcon = ({ focused, children }: { focused: boolean; children: React.ReactNode }) => (
    <View style={{
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: focused ? '#fff' : 'transparent',
        borderRadius: 22,
        width: 44,
        height: 44,
    }}>
        {children}
    </View>
);

export default function PatientTabsLayout() {
    const t = useT();
    const insets = useSafeAreaInsets();
    // New host requests and cleaning requests show on the tab bar from any screen.
    const pendingAssignments = usePendingRequestCount();
    const pendingSchedules = usePendingScheduleCount();
    const pendingRequests = pendingAssignments + pendingSchedules;
    // Host-side changes refresh the status badges live (Socket.io).
    useScheduleLiveUpdates();

    // Onboarding data never saved (SIRET, city…): finish it before home,
    // whichever way the cleaner got here (login, app restart, end of signup).
    const user = useAppSelector((s) => s.auth.user);
    if (cleanerNeedsOnboarding(user)) {
        return <Redirect href={'/cleaner/onboarding/housekeeper_welcome' as never} />;
    }

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: true,
                tabBarActiveTintColor: "#00C853",
                tabBarInactiveTintColor: "#8E8E93",
                tabBarLabelStyle: {
                    fontSize: 12,
                    fontWeight: '500',
                    marginTop: 2,
                    // color:"#8E8E93"
                    
                },
                tabBarStyle: {
                    backgroundColor: "#FFFFFF",
                    height: hp(60) + insets.bottom,
                    position: 'absolute',
                    bottom: 0,
                    left: wp(20),
                    right: wp(20),
                    borderTopWidth: 0.6,
                    elevation: 0,
                    shadowOpacity: 0,
                    paddingBottom: insets.bottom,
                    paddingTop: 8,
                },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    tabBarLabel: t("Home"),
                    tabBarIcon: ({ focused, color }) => (
                        <TabIcon focused={focused}>
                            <HomeIcon color={color} size={24} />
                        </TabIcon>
                    ),
                }}
            />
            <Tabs.Screen
                name="planning"
                options={{
                    tabBarLabel: t("Planning"),
                    tabBarIcon: ({ focused, color }) => (
                        <TabIcon focused={focused}>
                            <PlanningIcon color={color} size={24} />
                        </TabIcon>
                    ),
                }}
            />
            <Tabs.Screen
                name="request"
                options={{
                    tabBarLabel: t("Request"),
                    tabBarBadge: pendingRequests > 0 ? pendingRequests : undefined,
                    tabBarBadgeStyle: { backgroundColor: '#FF383C', color: '#FFFFFF', fontSize: 11 },
                    tabBarIcon: ({ focused, color }) => (
                        <TabIcon focused={focused}>
                            <RequestIcon color={color} size={24} />
                        </TabIcon>
                    ),
                }}
            />
            <Tabs.Screen
                name="message"
                options={{
                    tabBarLabel: t("Message"),
                    tabBarIcon: ({ focused, color }) => (
                        <TabIcon focused={focused}>
                            <MessageIcon color={color} size={24} />
                        </TabIcon>
                    ),
                }}
            />
            <Tabs.Screen
                name="menu"
                options={{
                    tabBarLabel: t("Menu"),
                    tabBarIcon: ({ focused, color }) => (
                        <TabIcon focused={focused}>
                            <MenuIcon color={color} size={24} />
                        </TabIcon>
                    ),
                }}
            />
        </Tabs>
    );
}