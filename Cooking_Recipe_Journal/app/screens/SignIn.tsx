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


export default function SignIn({ setCurrentComponent }: any) {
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
                    <Heading className="text-typography-900 leading-5">Sign In</Heading>

                    <VStack space="xs">
                        <Text className="text-typography-500 leading-3">Email</Text>
                        <Input>
                            <InputField type="text"></InputField>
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
                            <Pressable onPress={() => setCurrentComponent("Register")}>
                                <Text className="text-blue-500">Register</Text>
                            </Pressable>
                            <Pressable onPress={() => setCurrentComponent("ForgotPassword")}>
                                <Text className="text-blue-500">Forgot Password?</Text>
                            </Pressable>
                        </Box>
                    </VStack>

                    <Button className="bg-blue-500" onPress={() => setCurrentComponent("OTP")}>
                        <ButtonText className="text-typography-0 text-center flex-1">
                            Sign In
                        </ButtonText>
                    </Button>

                </VStack>
            </FormControl>
    )
}

