import { useState } from 'react';
import { VStack } from "@/components/ui/vstack"
import { Heading } from "@/components/ui/heading"
import { FormControl } from "@/components/ui/form-control"
import { Text } from "@/components/ui/text"
import { Box } from "@/components/ui/box"
import { Button, ButtonText } from "@/components/ui/button"
import { Input, InputField, InputIcon, InputSlot } from '@/components/ui/input';
import { EyeIcon } from 'lucide-react-native';
import { EyeOffIcon } from 'lucide-react-native';
import { Pressable } from 'react-native';

export default function ForgotPassword({ setCurrentComponent }: any) {

    return (
        <FormControl className="p-4 border rounded-lg border-outline-300">
            <VStack space="xl">
                <Heading className="text-typography-900 leading-5">Forgot Password</Heading>

                <VStack space="xs">
                    <Text className="text-typography-500 leading-3">Email</Text>
                    <Input>
                        <InputField type="text" />
                    </Input>

                    <Box className="flex flex-row items-center justify-between mt-2">
                        <Pressable className="mt-2" onPress={() => setCurrentComponent("SignIn")}>
                            <Text className="text-blue-500">Sign In</Text>
                        </Pressable>
                    </Box>
                </VStack>

                <Button className="bg-blue-500" onPress={() => setCurrentComponent("SignIn")}>
                    <ButtonText className="text-typography-0 text-center flex-1">
                        Send
                    </ButtonText>
                </Button>

            </VStack>
        </FormControl>
    )
}
