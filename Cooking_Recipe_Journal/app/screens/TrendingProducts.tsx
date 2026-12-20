import React from "react";
import { useState, useEffect } from 'react';
import { ScrollView } from "react-native";
import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Image } from "@/components/ui/image";


export default function TrendingProducts() {
    const [products, setProducts] = useState([])

    let url = "https://fakestoreapi.com/products"

    const getProducts =
        async () => {
            try {
                const response = await fetch(url)
                const json = await response.json();
                setProducts(json)
            }
            catch (error) {
                console.log(error)
            }
        }

    useEffect(
        () => {
            getProducts();
        },
        []
    )

    return (
        <Box className="w-full mt-2">
            <Heading size="xl" className="mb-2">
                Trending Products

            </Heading>

            <ScrollView
                horizontal
                style={{ width: "100%" }}
                showsHorizontalScrollIndicator={false}
                scrollEventThrottle={50}
            >
                <HStack space="md" className="w-full px-4">
                    {products.map(
                        (product: any, index: any) => {
                            return (
                                <Box
                                    key={index}
                                    className="flex-1 border-outline-100 border rounded-md p-4"
                                >
                                    <Image
                                        source={product.image}
                                        alt={"place" + index}
                                        className="w-48 h-48 rounded-md"
                                        resizeMode="cover"
                                    />
                                </Box>
                            );
                        })}

                </HStack>
            </ScrollView>
        </Box>
    )

}
