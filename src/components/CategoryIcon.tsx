import type { ComponentType } from 'react';
import {
  Apple, Baby, Bean, Candy, Droplet, Droplets, Drumstick, Fish, Flame, Leaf, Milk, MoreHorizontal, Tag, Wheat,
  Carrot, Egg, Coffee, Sprout, Cookie, Soup, Package, Sparkles, ShoppingCart, LayoutGrid, LayoutDashboard,
  Utensils, Mountain, type LucideProps,
} from 'lucide-react';

// Explicit map instead of `import * as Lucide` — keeps ~600 unused icons out of the bundle.
const ICONS: Record<string, ComponentType<any>> = {
  Apple, Baby, Beans: Bean, Bean, Candy, Droplet, Droplets, Drumstick, Fish, Flame, Leaf, Milk, MoreHorizontal,
  Tag, Wheat, Carrot, Egg, Coffee, Sprout, Cookie, Soup, Package, Sparkles, ShoppingCart, LayoutGrid,
  LayoutDashboard, Utensils, Mountain,
};

type CategoryIconProps = { name: string; size?: number | string; strokeWidth?: number | string; className?: string };

export const CategoryIcon = ({ name, ...props }: CategoryIconProps) => {
  const Icon = ICONS[name] || Tag;
  return <Icon {...props} />;
};
