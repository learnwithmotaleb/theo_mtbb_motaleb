import { useT } from '@/i18n';
import { CalendarIcon } from '@/assets/icons/cleaner_icon/CalendarIcon';
import { ClockIcon } from '@/assets/icons/host_icon/ClockIcon';
import { CleaningValidatedModal } from '@/components/host/task_status/CleaningValidatedModal';
import { CustomButton } from '@/components/shared/CustomButton';
import { Body2, Body4, Caption2, Caption3, Caption4 } from '@/components/typo/Typography';
import { Colors } from '@/constants/theme';
import { TaskStatusScreenData } from '@/types/taskStatus';
import { AppImage } from '@/components/shared/AppImage';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { hp, wp } from '../../../../utils/responsiveDevice';

export function ChecklistScreen({
    data,
    onValidate,
    onReject,
    onContactCleaner,
    isBusy,
    validated,
    unpaid,
    onPay,
}: {
    data: TaskStatusScreenData['completed'];
    /** Releases the escrowed payout to the cleaner. */
    onValidate?: () => Promise<boolean> | boolean;
    /** Sends the job back to the cleaner for a redo. */
    onReject?: () => void;
    onContactCleaner?: () => void;
    isBusy?: boolean;
    /**
     * The host already validated this cleaning: show the proof read-only,
     * without the validate / invalidate buttons.
     */
    validated?: boolean;
    /** Not paid yet: offer the payment, here and right after validating. */
    unpaid?: boolean;
    onPay?: () => void;
}) {
    const t = useT();
    const [modalVisible, setModalVisible] = useState(false);

    const handleValidate = async () => {
        // The confirmation modal only appears once the release succeeded.
        const ok = onValidate ? await onValidate() : true;
        if (ok) setModalVisible(true);
    };

    return (
        <>
            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <View style={{ marginTop: hp(10) }}>
                    <Body4 color={Colors.PRIMARY_TEXT}>{t("Checklist Header")}</Body4>
                    <Caption3 color={Colors.TEXT_COLOR} style={{ marginBottom: hp(16) }}>
                        {data.date ? t("Cleaning completed on {date}", { date: data.date }) : t("Cleaning completed")}
                    </Caption3>
                </View>

                {unpaid && (
                    <View style={styles.unpaidBox}>
                        <Caption2 color={'#B35A00'}>{t('This cleaning has not been paid yet.')}</Caption2>
                        <Caption3 color={Colors.TEXT_COLOR}>
                            {t('Pay by card or confirm that you paid outside the app.')}
                        </Caption3>
                        {onPay ? (
                            <Pressable style={styles.payBtn} onPress={onPay}>
                                <Caption2 color={'#FFFFFF'}>{t('Pay for the cleaning')}</Caption2>
                            </Pressable>
                        ) : null}
                    </View>
                )}

                {validated && (
                    <View style={styles.validatedBox}>
                        <Caption3 color={Colors.COLOR_ACTIVE}>
                            {t("You already validated this cleaning.")}
                        </Caption3>
                    </View>
                )}

                {/* Apartment card */}
                <View style={styles.apartmentCard}>
                    <View style={{ flexDirection: 'row', }}>
                        <AppImage source={data.apartmentImage} style={styles.thumb} contentFit="cover" />
                        <View style={styles.apartmentInfo}>
                            <Caption2 color={Colors.PRIMARY_TEXT} numberOfLines={1}>
                                {data.apartmentName}
                            </Caption2>
                            <View style={styles.infoRow}>
                                <View style={{ marginTop: hp(5) }}>
                                    <CalendarIcon size={18} color={Colors.TEXT_COLOR} />
                                </View>

                                <View>
                                    <Caption3 color={Colors.TEXT_COLOR}>{t("Date:")}</Caption3>
                                    <Caption4 color={Colors.PRIMARY_TEXT}>{data.date}</Caption4>
                                </View>
                            </View>
                            <View style={styles.infoRow}>
                                <ClockIcon size={13} color={Colors.TEXT_COLOR} />
                                <View>
                                    <Caption3 color={Colors.TEXT_COLOR}>{t("Time:")}</Caption3>
                                    <Caption4 color={Colors.PRIMARY_TEXT}>{data.time}</Caption4>
                                </View>
                            </View>
                        </View>
                    </View>
                    {/* Cleaner row: name and role get the full width; the
                        contact button sits on its own line below them. */}
                    <View style={styles.cleanerBlock}>
                        <View style={styles.cleanerRow}>
                            <AppImage source={data.cleanerImage} style={styles.cleanerAvatar} contentFit="cover" />
                            <View style={styles.cleanerText}>
                                <Body4 color={Colors.PRIMARY_TEXT} numberOfLines={1}>
                                    {data.cleanerName}
                                </Body4>
                                <Caption3 color={Colors.TEXT_COLOR} numberOfLines={1}>
                                    {t("Assigned Cleaner")}
                                </Caption3>
                            </View>
                        </View>
                        {onContactCleaner ? (
                            <Pressable style={styles.contactBtn} onPress={onContactCleaner}>
                                <Caption3 color={"#4352EF"} numberOfLines={1}>
                                    {t("Contact {name}", { name: data.cleanerName })}
                                </Caption3>
                            </Pressable>
                        ) : null}
                    </View>
                </View>



                {/* Photos */}
                <View style={styles.photoGalarry}>
                    <Caption2 color={Colors.TEXT_COLOR} align="center" style={styles.photosLabel}>
                        {t("Photos")}
                    </Caption2>
                    {data.photos.map((photo, idx) => (
                        <View key={idx} style={styles.photoWrapper}>
                            {/* Proof photos belong to the cleaner's submission,
                                so the host reviews them but cannot remove one. */}
                            <AppImage source={photo} style={styles.photo} contentFit="cover" />
                        </View>
                    ))}
                </View>

                {/* Notes */}
                <Body2 color={Colors.PRIMARY_TEXT} style={{ marginTop: hp(16), marginBottom: hp(6) }}>
                    {t("🧹 Notes from the housekeeper")}
                </Body2>
                <Caption3 color={Colors.TEXT_COLOR}>{data.notes}</Caption3>
            </ScrollView>

            {/* Footer buttons — only while the proof still awaits the host. */}
            {!validated && (
            <View style={styles.footer}>
                <CustomButton
                    title={t("Invalidated")}
                    onPress={() => onReject?.()}
                    disabled={isBusy}
                    width="45%"
                    backgroundColor={Colors.BORDER_COLOR}
                    color={"#8E8E93"}
                    borderRadius={wp(8)}
                    height={hp(52)}
                />
                <CustomButton
                    title={t("Validate cleaning")}
                    onPress={handleValidate}
                    disabled={isBusy}
                    width="52%"
                    backgroundColor={Colors.COLOR_ACTIVE}
                    color="#fff"
                    borderRadius={wp(
                        8)}
                    height={hp(52)}
                />
            </View>
            )}

            {/* Modal */}
            <CleaningValidatedModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onPay={unpaid ? onPay : undefined}
            />
        </>
    );
}

const styles = StyleSheet.create({
    scroll: { paddingBottom: hp(100) },
    apartmentCard: {

        backgroundColor: Colors.INPUT_BACKGROUND,
        borderRadius: wp(12),
        // borderWidth: 1,
        // borderColor: Colors.BORDER_COLOR,
        // overflow: 'hidden',
        marginBottom: hp(12),
    },
    thumb: {
        width: wp(100),
        height: hp(120),
        borderRadius: wp(10)
    },
    apartmentInfo: {
        flex: 1,
        padding: wp(12),
        gap: hp(8)
    },
    infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: wp(6) },
    cleanerBlock: {
        padding: wp(14),
        gap: hp(12),
        marginTop: hp(4),
    },
    cleanerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: wp(12),
    },
    cleanerText: { flex: 1, minWidth: 0, gap: hp(2) },
    cleanerAvatar: { width: wp(44), height: wp(44), borderRadius: wp(22) },
    contactBtn: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: wp(12),
        paddingVertical: hp(10),
        borderRadius: wp(8),
        backgroundColor: "#F3F3FE",
    },
    unpaidBox: {
        backgroundColor: '#FF8D281A',
        borderRadius: wp(10),
        padding: wp(12),
        marginBottom: hp(12),
        gap: hp(6),
    },
    payBtn: {
        marginTop: hp(4),
        backgroundColor: Colors.PRIMARY_TEXT,
        borderRadius: wp(8),
        paddingVertical: hp(10),
        alignItems: 'center',
    },
    validatedBox: {
        backgroundColor: '#22C55E1A',
        borderRadius: wp(8),
        padding: wp(10),
        marginBottom: hp(12),
        alignItems: 'center',
    },
    photoGalarry:{
        backgroundColor:Colors.INPUT_BACKGROUND,
        borderRadius:wp(10),
        // padding:wp(10)
    },
    photosLabel: { 
        marginBottom: hp(12)
     },
    photoWrapper: {
         position: 'relative',
          marginBottom: hp(8) 
        },
    photo: {
         width: '100%',
          height: hp(450),
          borderRadius:wp(15)
        },
    closeBtn: {
        position: 'absolute', top: wp(8), right: wp(8),
        width: wp(28), height: wp(28), borderRadius: wp(6),
        backgroundColor: '#ffffff',
        alignItems: 'center', justifyContent: 'center',
    },
    footer: {
        // position: 'absolute', bottom: 0, left: 0, right: 0,
        flexDirection: 'row',
        gap: wp(10),
        // padding: wp(20),
        backgroundColor: Colors.APP_BACKGROUND,
        // borderTopWidth: 1,
        // borderColor: Colors.BORDER_COLOR,
    },
});



