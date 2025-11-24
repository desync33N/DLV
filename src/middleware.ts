
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySession } from '@/lib/session';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const adminRoutes = [
    '/admin/dashboard',
    '/admin/orders',
    '/admin/products',
    '/admin/returns',
    '/admin/qanda',
    '/admin/discounts',
    '/admin/promotions',
    '/admin/users',
    '/admin/settings',
    '/admin/reports',
    '/admin/blog',
  ];
  
  const deliveryRoutes = [
      '/delivery/dashboard',
  ];
  
  const protectedRoutes = [...adminRoutes, ...deliveryRoutes];

  if (protectedRoutes.some(path => pathname.startsWith(path))) {
    const sessionCookie = request.cookies.get('session')?.value;
    if (!sessionCookie) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    const user = await verifySession(sessionCookie);

    if (!user) {
        return NextResponse.redirect(new URL('/login', request.url));
    }

    if ((pathname.startsWith('/admin/users') || pathname.startsWith('/admin/settings') || pathname.startsWith('/admin/reports') || pathname.startsWith('/admin/blog')) && user.role !== 'admin') {
      return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }
    
    if (pathname.startsWith('/admin') && !['admin', 'manager'].includes(user.role)) {
      return NextResponse.redirect(new URL('/', request.url));
    }

    if (pathname.startsWith('/delivery') && user.role !== 'delivery_staff') {
        return NextResponse.redirect(new URL('/', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/delivery/:path*'],
};
