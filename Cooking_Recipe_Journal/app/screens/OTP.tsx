import { Button, ButtonText } from "@/components/ui/button"
import { FormControl } from "@/components/ui/form-control"
import { Heading } from "@/components/ui/heading"
import { Input, InputField, InputIcon, InputSlot } from '@/components/ui/input';
import { Text } from "@/components/ui/text"
import { Box } from "@/components/ui/box"
import { VStack } from "@/components/ui/vstack"
import { EyeIcon } from 'lucide-react-native';
import { EyeOffIcon } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { useState } from 'react';
import { OtpInput } from "react-native-otp-entry"
import { Link } from "expo-router"

export default function OTP({ setCurrentComponent }: any) {
    return (
        <Box className="border-outline-300 border rounded-lg">
            <Box className="p-8">
                <Heading className="text-typography-900 leading-5">Enter the code we've sent your email address.</Heading>

                <VStack className="mt-4" space="lg">
                    <OtpInput numberOfDigits={6} onTextChange={(text) => console.log(text)} />
                    <Button className="bg-blue-500" onPress={() => setCurrentComponent("Profile")}>
                        <ButtonText>Continue</ButtonText>
                    </Button>
                </VStack>
            </Box>
        </Box>
    );
}
