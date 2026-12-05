import {
  Car,
  Gamepad2,
  GraduationCap,
  Heart,
  Home,
  ShoppingBag,
  Utensils,
  Zap,
} from 'lucide-react';
import type { BudgetCategoryIcon as BudgetIconName } from '../types/budget';

interface BudgetCategoryIconProps {
  icon: BudgetIconName;
  className?: string;
}

export function BudgetCategoryIcon({
  icon,
  className = 'h-4 w-4',
}: BudgetCategoryIconProps) {
  switch (icon) {
    case 'home':
      return <Home className={className} />;
    case 'utensils':
      return <Utensils className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'graduation':
      return <GraduationCap className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    case 'shopping':
    default:
      return <ShoppingBag className={className} />;
  }
}
