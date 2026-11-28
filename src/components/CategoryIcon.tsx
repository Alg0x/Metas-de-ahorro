import {
  Briefcase,
  Car,
  GraduationCap,
  Home,
  Laptop,
  Plane,
  ShieldCheck,
  Target,
} from 'lucide-react';
import type { GoalCategory } from '../types/savings';

interface CategoryIconProps {
  category: GoalCategory;
  className?: string;
}

export function CategoryIcon({ category, className = 'w-5 h-5' }: CategoryIconProps) {
  switch (category) {
    case 'vehiculo':
      return <Car className={className} />;
    case 'emergencia':
      return <ShieldCheck className={className} />;
    case 'educacion':
      return <GraduationCap className={className} />;
    case 'tecnologia':
      return <Laptop className={className} />;
    case 'viaje':
      return <Plane className={className} />;
    case 'hogar':
      return <Home className={className} />;
    case 'negocio':
      return <Briefcase className={className} />;
    case 'otro':
    default:
      return <Target className={className} />;
  }
}
