import { Link } from '@inertiajs/react';
import {
    ArrowLeftRight,
    BarChart3,
    Building2,
    FolderGit2,
    Hash,
    LayoutGrid,
    Layers,
    LifeBuoy,
    MapPin,
    Package,
    QrCode,
    ScanLine,
    SearchCheck,
    Truck,
    Wrench,
    BookOpen,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarGroup,
    SidebarGroupLabel,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    { title: 'Dashboard', href: dashboard(), icon: LayoutGrid },
];

const inventoryNavItems: NavItem[] = [
    { title: 'Overview',     href: '/inventory',              icon: Layers },
    { title: 'Stock',        href: '/inventory/stocks',       icon: BarChart3 },
    { title: 'Items',        href: '/inventory/items',        icon: Package },
    { title: 'Receiving',    href: '/inventory/receiving',    icon: Truck },
    { title: 'Serials',      href: '/inventory/serials',      icon: Hash },
    { title: 'Assets',       href: '/inventory/assets',       icon: Wrench },
    { title: 'Barcodes',     href: '/inventory/barcodes',     icon: QrCode },
    { title: 'Scan',         href: '/inventory/scan',         icon: ScanLine },
    { title: 'Movements',    href: '/inventory/movements',    icon: ArrowLeftRight },
    { title: 'Traceability', href: '/inventory/traceability', icon: SearchCheck },
];

const masterNavItems: NavItem[] = [
    { title: 'Vendors',   href: '/inventory/vendors',   icon: Building2 },
    { title: 'Locations', href: '/inventory/locations', icon: MapPin },
];

const footerNavItems: NavItem[] = [
    {
        title: 'Repository',
        href: 'https://github.com/laravel/react-starter-kit',
        icon: FolderGit2,
    },
    {
        title: 'Documentation',
        href: 'https://laravel.com/docs/starter-kits#react',
        icon: BookOpen,
    },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />

                {/* Inventory Group */}
                <SidebarGroup className="px-2 py-0">
                    <SidebarGroupLabel>Inventory</SidebarGroupLabel>
                    <SidebarMenu>
                        {inventoryNavItems.map(item => (
                            <SidebarMenuItem key={item.title}>
                                <SidebarMenuButton asChild tooltip={{ children: item.title }}>
                                    <Link href={item.href} prefetch>
                                        {item.icon && <item.icon />}
                                        <span>{item.title}</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </SidebarGroup>

                {/* Master Data Group */}
                <SidebarGroup className="px-2 py-0">
                    <SidebarGroupLabel>Master Data</SidebarGroupLabel>
                    <SidebarMenu>
                        {masterNavItems.map(item => (
                            <SidebarMenuItem key={item.title}>
                                <SidebarMenuButton asChild tooltip={{ children: item.title }}>
                                    <Link href={item.href} prefetch>
                                        {item.icon && <item.icon />}
                                        <span>{item.title}</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
