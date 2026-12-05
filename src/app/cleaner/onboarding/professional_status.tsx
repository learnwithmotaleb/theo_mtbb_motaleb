import { useT } from '@/i18n';
import { ShieldCheckIcon } from '@/assets/icons/cleaner_icon/ShieldCheckIcon';
import { CustomButton } from '@/components/shared/CustomButton';
import { InfoCard } from '@/components/shared/InfoCard';
import SectionTitle from '@/components/shared/SectionTitle';
import { StepIndicator } from '@/components/shared/StepIndicator';
import { Body4, Caption1, Caption3, H1 } from '@/components/typo/Typography';
import { Colors } from '@/constants/theme';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { updateOnboarding } from '@/redux/slices/cleanerOnboardingSlice';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    TextInput,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hp, wp } from '../../../../utils/responsiveDevice';

export default function ProfessionalStatusScreen() {
    const t = useT();
    const router = useRouter();
    const dispatch = useAppDispatch();
    const draft = useAppSelector((state) => state.cleanerOnboarding);
    const [siret, setSiret] = useState(draft.siretNumber);
    const [error, setError] = useState('');
    const [isLoading] = useState(false);

    // SIRET is often written "123 456 789 00012" — spaces and dots are allowed
    // and dropped, so only the 14 digits are validated and saved.
    const siretDigits = siret.replace(/[\s.]/g, '');

    const validate = (): boolean => {
        if (!siretDigits) {
            setError('SIRET Number is required');
            return false;
        }
        if (!/^\d{14}$/.test(siretDigits)) {
            setError('SIRET Number must be exactly 14 digits');
            return false;
        }
        setError('');
        return true;
    };

    // Nothing is sent yet — the whole wizard is submitted in one PATCH at the
    // end, so a cleaner can go back and change an answer without half-saving.
    const handleContinue = () => {
        if (!validate()) return;
        dispatch(updateOnboarding({ siretNumber: siretDigits }));
        router.push('/cleaner/onboarding/work-location');
    };

    return (
        <SafeAreaView style={styles.safe}>
            <SectionTitle title="Gestlio" />

            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <View style={{ marginVertical: hp(30) }}>
                    <StepIndicator
                        totalSteps={5}
                        currentStep={2}
                        activeColor={Colors.COLOR_ACTIVE}
                    />
                </View>

                <H1 color={"#4B4B4B"} style={styles.title}>
                    {t("Lets verify your professional status")}
                </H1>
                <Caption3 color={Colors.SECONDARY_TEXT} style={styles.subtitle}>
                    {t("Enter your SIRET Number so we can verify your self-employed status")}
                </Caption3>

                <Body4 color={Colors.SECONDARY_TEXT} style={styles.label}>
                    {t("SIRET Number")}
                </Body4>
                <View style={[styles.inputBox, error ? styles.inputError : null]}>
                    <TextInput
                        style={styles.input}
                        value={siret}
                        onChangeText={(t) => {
                            setSiret(t.replace(/[^0-9]/g, ''));
                            if (error) setError('');
                        }}
                        placeholder={t("14 Digits")}
                        placeholderTextColor={Colors.PLACEHOLDER_TEXT}
                        keyboardType="numeric"
                        maxLength={20} // 14 digits + optional spaces/dots
                    />
                </View>
                {error ? (
                    <Caption1 color={Colors.COLOR_DANGER} style={styles.errorText}>
                        {t(error)}
                    </Caption1>
                ) : null}

                <InfoCard
                    icon={<ShieldCheckIcon size={20} color={Colors.COLOR_ACTIVE} />}
                    title={t("This verification is secured and only takes a few seconds")}
                    style={styles.infoCard}
                />
            </ScrollView>

            <View style={styles.footer}>
                <CustomButton
                    title={t("Continue")}
                    isLoading={isLoading}
                    disabled={isLoading}
                    onPress={handleContinue}
                    backgroundColor={Colors.BG_BLACK}
                    width="100%"
                    height={hp(54)}
                    borderRadius={wp(14)}
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: Colors.APP_BACKGROUND,
        paddingHorizontal: wp(20)
    },
    scroll: {
        //  paddingHorizontal: wp(20),
        paddingBottom: hp(20)
    },
    title: {
        marginBottom: hp(8),
        lineHeight: hp(38)
    },
    subtitle: { marginBottom: hp(28) },
    label: { marginBottom: hp(8) },
    inputBox: {
        backgroundColor: Colors.INPUT_BACKGROUND,
        borderRadius: wp(14),
        borderWidth: 1,
        borderColor: Colors.BORDER_COLOR,
        paddingHorizontal: wp(16),
        marginBottom: hp(4),
    },
    inputError: { borderColor: Colors.COLOR_DANGER },
    input: {
        height: hp(54),
        color: Colors.PRIMARY_TEXT,
        fontFamily: 'Poppins_400Regular',
        fontSize: wp(15),
    },
    errorText: { marginBottom: hp(10) },
    infoCard: { marginTop: hp(20) },
    footer: {
        // paddingHorizontal: wp(20),
        // paddingBottom: hp(24),
        // paddingTop: hp(10),
        backgroundColor: Colors.APP_BACKGROUND,
    },
});