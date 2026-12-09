import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from '@/components/layout/Layout'
import AdminRoute from '@/components/auth/AdminRoute'
import RequireAuth from '@/components/auth/RequireAuth'
import AdminLayout from '@/components/admin/AdminLayout'
import AdminPage from '@/components/admin/AdminPage'
import QuotesManager from '@/components/admin/QuotesManager'
import OrdersManager from '@/components/admin/OrdersManager'
import ProductsManager from '@/components/admin/ProductsManager'
import PortfolioManager from '@/components/admin/PortfolioManager'
import ContactSettings from '@/components/admin/ContactSettings'
import UsersManager from '@/components/admin/UsersManager'
import Home from '@/pages/Home'
import Shop from '@/pages/Shop'
import ProductDetail from '@/pages/ProductDetail'
import Services from '@/pages/Services'
import Customise from '@/pages/Customise'
import OurWork from '@/pages/OurWork'
import About from '@/pages/About'
import Resellers from '@/pages/Resellers'
import Quote from '@/pages/Quote'
import QuoteView from '@/pages/QuoteView'
import Contact from '@/pages/Contact'
import Auth from '@/pages/Auth'
import Cart from '@/pages/Cart'
import Checkout from '@/pages/Checkout'
import Account from '@/pages/Account'
import NotFound from '@/pages/NotFound'

// The charts library is only downloaded when an admin opens the dashboard
const Dashboard = lazy(() => import('@/pages/admin/Dashboard'))

function Spinner() {
    return (
        <div className="flex min-h-[50vh] items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-brand" />
        </div>
    )
}

export default function App() {
    return (
        <Routes>
            {/* Public site */}
            <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="shop" element={<Shop />} />
                <Route path="shop/:slug" element={<ProductDetail />} />
                <Route path="services" element={<Services />} />
                <Route path="customise" element={<Customise />} />
                <Route path="our-work" element={<OurWork />} />
                <Route path="about" element={<About />} />
                <Route path="resellers" element={<Resellers />} />
                <Route path="quote" element={<Quote />} />
                <Route path="quote/:token" element={<QuoteView />} />
                <Route path="contact" element={<Contact />} />
                <Route path="auth" element={<Auth />} />
                <Route path="cart" element={<Cart />} />
                <Route
                    path="checkout"
                    element={
                        <RequireAuth>
                            <Checkout />
                        </RequireAuth>
                    }
                />
                <Route
                    path="account"
                    element={
                        <RequireAuth>
                            <Account />
                        </RequireAuth>
                    }
                />
                <Route path="*" element={<NotFound />} />
            </Route>

            {/* Admin area: its own sidebar layout */}
            <Route
                path="/admin"
                element={
                    <AdminRoute>
                        <AdminLayout />
                    </AdminRoute>
                }
            >
                <Route
                    index
                    element={
                        <Suspense fallback={<Spinner />}>
                            <Dashboard />
                        </Suspense>
                    }
                />
                <Route
                    path="quotes"
                    element={
                        <AdminPage title="Quotes" subtitle="Requests from visitors. Send prices and track every quote.">
                            <QuotesManager />
                        </AdminPage>
                    }
                />
                <Route
                    path="orders"
                    element={
                        <AdminPage title="Orders" subtitle="Confirm prices, update statuses and email customers.">
                            <OrdersManager />
                        </AdminPage>
                    }
                />
                <Route
                    path="products"
                    element={
                        <AdminPage title="Products" subtitle="Prices, photos and what shows in the shop.">
                            <ProductsManager />
                        </AdminPage>
                    }
                />
                <Route
                    path="portfolio"
                    element={
                        <AdminPage title="Portfolio" subtitle="Photos of finished work for the Our Work page.">
                            <PortfolioManager />
                        </AdminPage>
                    }
                />
                <Route
                    path="users"
                    element={
                        <AdminPage title="Users" subtitle="Everyone with an account, their activity and their access.">
                            <UsersManager />
                        </AdminPage>
                    }
                />
                <Route
                    path="contact"
                    element={
                        <AdminPage title="Contact details" subtitle="Shown on the Contact page, footer and quote page.">
                            <ContactSettings />
                        </AdminPage>
                    }
                />
                <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
        </Routes>
    )
}