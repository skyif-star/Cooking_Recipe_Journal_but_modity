
import { Box } from "@/components/ui/box"
import TrendingProducts from '../screens/TrendingProducts';
import ProductList from '../screens/ProductList';


export default function HomeScreen() {
  return (
    <Box className="pt-12 pb-2.5 px-4 md:px-0 bg-white flex-1 overflow-auto">
      <TrendingProducts/>

      <ProductList />

    </Box>

  );
}
