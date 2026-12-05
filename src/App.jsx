import { Routes, Route } from 'react-router-dom'
import Layout from '@/components/layout/Layout'
import AdminRoute from '@/components/auth/AdminRoute'
import RequireAuth from '@/components/auth/RequireAuth'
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
import Admin from '@/pages/Admin'
import NotFound from '@/pages/NotFound'

export default function App() {
    return (
        <Routes>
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
                <Route
                    path="admin"
                    element={
                        <AdminRoute>
                            <Admin />
                        </AdminRoute>
                    }
                />
                <Route path="*" element={<NotFound />} />
            </Route>
        </Routes>
    )
}