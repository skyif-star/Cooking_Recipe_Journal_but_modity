import { useState } from 'react';
import { VStack } from "@/components/ui/vstack"
import { HStack } from "@/components/ui/hstack"
import { Heading } from "@/components/ui/heading"
import { Text } from "@/components/ui/text"
import { Button, ButtonText } from "@/components/ui/button"
import { ChevronRight, User, Settings, Blinds, Tablets, MessageCircleQuestionIcon, HeadsetIcon } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { ScrollView } from 'react-native'
import { Link, LinkText } from "@/components/ui/link"
import { Divider } from "@/components/ui/divider"
import { Icon } from "@/components/ui/icon"
import { Alert } from 'react-native'

import {
    Avatar,
    AvatarBadge,
    AvatarFallbackText,
    AvatarImage,
} from "@/components/ui/avatar"

export default function Profile({ setCurrentComponent }: any) {

    const logoutAlert = () => {
        Alert.alert(
            "Confirmation",
            "Do you want to logout?",
            [
                {
                    text: "Cancel",
                    onPress: () => console.log("Cancel Pressed"),
                    style: "cancel"
                },
                {
                    text: "Logout",
                    onPress: () => setCurrentComponent("SignIn")
                }
            ],
            { cancelable: false } // Optional: prevents dismissing by tapping outside the alert
        );
    };

    return (
        <ScrollView>

            <VStack className="px-5 py-4 flex-1" space="lg">
                <Heading className="mb-1">Profile</Heading>

                <HStack className="justify-between items-center">
                    <HStack space="md">

                        <Avatar className="bg-primary-500">
                            <AvatarFallbackText>SM LAU</AvatarFallbackText>
                            <AvatarImage source={require('../../assets/images/myPhoto.jpg')} />
                        </Avatar>

                        <VStack>
                            <Text>SM LAU</Text>
                            <Link>
                                <LinkText size="sm" className="text-typography-500 no-underline hover:text-typography-500 active:text-typography-500">
                                    Show Profile
                                </LinkText>
                            </Link>
                        </VStack>
                    </HStack>
                    <Pressable>
                        <Icon as={ChevronRight} />
                    </Pressable>
                </HStack>

                <Divider className='my-2' />

                <VStack space="lg">
                    <HStack className="justify-between">
                        <HStack space="md">
                            <Icon as={User} />
                            <Text>Personal Info</Text>
                        </HStack>
                        <Pressable>
                            <Icon as={ChevronRight} />
                        </Pressable>
                    </HStack>

                    <HStack className="justify-between">
                        <HStack space="md">
                            <Icon as={Settings} />
                            <Text>Account</Text>
                        </HStack>
                        <Pressable>
                            <Icon as={ChevronRight} />
                        </Pressable>
                    </HStack>
                </VStack>

                <Divider className='my-2' />

                <VStack space="lg">
                    <Heading className="mb-1">Privacy Policy</Heading>
                    <HStack className="justify-between">
                        <HStack space="md">
                            <Icon as={Blinds} />
                            <Text>Terms and Conditions</Text>
                        </HStack>
                        <Pressable>
                            <Icon as={ChevronRight} />
                        </Pressable>
                    </HStack>

                    <HStack className="justify-between">
                        <HStack space="md">
                            <Icon as={Tablets} />
                            <Text>Terms of Services</Text>
                        </HStack>
                        <Pressable>
                            <Icon as={ChevronRight} />
                        </Pressable>
                    </HStack>
                </VStack>

                <Divider className='my-2' />

                <VStack space="lg">
                    <Heading className="mb-1">Support</Heading>
                    <HStack className="justify-between">
                        <HStack space="md">
                            <Icon as={MessageCircleQuestionIcon} />
                            <Text>Get Help</Text>
                        </HStack>
                        <Pressable>
                            <Icon as={ChevronRight} />
                        </Pressable>
                    </HStack>

                    <HStack className="justify-between">
                        <HStack space="md">
                            <Icon as={HeadsetIcon} />
                            <Text>Contact Support</Text>
                        </HStack>
                        <Pressable>
                            <Icon as={ChevronRight} />
                        </Pressable>
                    </HStack>
                </VStack>

                <Divider className='my-2' />

                <Button
                    variant="outline"
                    onPress={logoutAlert}
                >
                    <ButtonText>Logout</ButtonText>
                </Button>
            </VStack>
        </ScrollView>
    );
}
