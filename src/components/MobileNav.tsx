import { useUIStore } from '../store/useUIStore';
import { LayoutDashboard, Users, PlusCircle, User } from 'lucide-react';

export function MobileNav() {
  const { activeSection, setActiveSection, setSelectedGroupId } = useUIStore();

  const handleNavClick = (section: any) => {
    setSelectedGroupId(null);
    setActiveSection(section);
  };

  const navItems = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'groups', label: 'Groups', icon: Users },
    { id: 'expenses', label: 'Add', icon: PlusCircle },
    { id: 'profile', label: 'Profile', icon: User },
  ] as const;

  return (
    <div className="md:hidden fixed bottom-4 left-4 right-4 glass-panel rounded-2xl p-2 z-50 flex justify-around border-opacity-40 shadow-2xl">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeSection === item.id;
        return (
          <button
            key={item.id}
            onClick={() => handleNavClick(item.id)}
            className={`flex flex-col items-center gap-1 p-2 transition-all duration-300 ${
              isActive ? 'text-blue-400 scale-105' : 'text-slate-400'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-medium">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
