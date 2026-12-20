import React from "react";
import { Heart, StarIcon } from "lucide-react-native";
import { Pressable, ScrollView } from "react-native";
import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Image } from "@/components/ui/image";
import { Text } from "@/components/ui/text";
import { Tooltip, TooltipContent, TooltipText } from "@/components/ui/tooltip";
import { VStack } from "@/components/ui/vstack";
import { useState } from 'react';

export default function TabPanelData({ tabsData, activeTab }: any) {
    const [likes, setLikes]: any = useState([]);

    return (
        <ScrollView
            contentContainerClassName="justify-between pb-72"
            showsVerticalScrollIndicator={false}
        >
            {tabsData.map((tab: any, index: any) => {
                return (
                    <Box key={index}>
                        {tab.name.toLowerCase() === activeTab.title.toLowerCase() &&
                            tab.data.map((product: any, index: any) => {
                                return (
                                    <Box key={index} className="my-2">
                                        <Pressable className="w-full">
                                            <Box className="overflow-hidden rounded-md h-72">
                                                <Image
                                                    source={product.image}
                                                    className="w-full h-72"
                                                    alt={`${product.title} image`}
                                                    resizeMode="contain"
                                                />
                                            </Box>
                                        </Pressable>

                                        <Pressable
                                            onPress={() => {
                                                if (likes.includes(product.title)) {
                                                    const newLikes = likes.filter(
                                                        (like: any) => like !== product.title
                                                    );
                                                    setLikes(newLikes);
                                                    return;
                                                } else {
                                                    setLikes([...likes, product.title]);
                                                }
                                            }}
                                            className="absolute top-3 right-4 h-6 w-6 justify-center items-center"
                                        >
                                            <Heart
                                                size={18}
                                                fill={`${likes.includes(product.title)
                                                    ? "red"
                                                    : "gray"
                                                    }`}
                                                color={`${likes.includes(product.title)
                                                    ? "red"
                                                    : "gray"
                                                    }`}
                                            />

                                        </Pressable>

                                        <HStack className="justify-between py-2 items-start">
                                            <VStack space="sm" className="flex-1">
                                                <Text className="font-semibold text-typography-900">
                                                    {product.title}
                                                </Text>
                                                <Text size="sm" className="text-typography-500">
                                                    {product.description.length > 160
                                                        ? product.description.slice(0, 160) + "..."
                                                        : product.description}
                                                </Text>
                                                <HStack>
                                                    <Text
                                                        size="sm"
                                                        className="font-semibold text-typography-900"
                                                    >
                                                        ${product.price} USD
                                                    </Text>
                                                </HStack>
                                            </VStack>
                                            <Tooltip
                                                trigger={(triggerProps: any) => {
                                                    return (
                                                        <HStack className="items-center flex-start" >
                                                            <Icon
                                                                as={StarIcon}
                                                                size="2xs"
                                                                {...triggerProps}
                                                                className="stroke-typography-900 fill-typography-900"

                                                            />
                                                            <Text
                                                                size="sm"
                                                                className="pl-1 text-typography-900"
                                                            >
                                                                {product.rating.rate}
                                                            </Text>
                                                        </HStack>
                                                    );
                                                }}
                                            >
                                                <TooltipContent>
                                                    <TooltipText className="text-white px-2 py-1">
                                                        Ratings
                                                    </TooltipText>
                                                </TooltipContent>
                                            </Tooltip>
                                        </HStack>
                                    </Box>
                                );
                            })}
                    </Box>
                );
            })}
        </ScrollView>
    );
};
