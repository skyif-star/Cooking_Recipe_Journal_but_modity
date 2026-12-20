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

export default function Register({ setCurrentComponent }: any) {
    const [showPassword, setShowPassword] = useState(false);

    const switchShowingPassword = () => {
        setShowPassword(
            (showState) => {
                return !showState;
            }
        )
    }

    return (
        <FormControl className="p-4 border round-lg border-outline-300">
            <VStack space="xl">
                <Heading className="text-typography-900 leading-5">Register</Heading>

                <VStack space="xs">
                    <Text className="text-typography-500 leading-3">Email</Text>
                    <Input>
                        <InputField type="text" />
                    </Input>
                </VStack>

                <VStack space="xs">
                    <Text className="text-typography-500 leading-3">Password</Text>
                    <Input>
                        <InputField type={showPassword ? "text" : "password"} />
                        <InputSlot className="pr-3" onPress={switchShowingPassword}>
                            <InputIcon as={showPassword ? EyeIcon : EyeOffIcon} className="text-blue-500"></InputIcon>
                        </InputSlot>
                    </Input>

                    <Box className="flex flex-row items-center justify-between mt-2">
                        <Pressable onPress={() => setCurrentComponent("SignIn")}>
                            <Text className="text-blue-500">Sign In</Text>
                        </Pressable>
                    </Box>
                </VStack>

                <Button className="bg-blue-500" onPress={() => setCurrentComponent("SignIn")}>
                    <ButtonText className="text-typography-0 text-center flex-1">
                        Register
                    </ButtonText>
                </Button>
            </VStack>
        </FormControl>

    )
}
