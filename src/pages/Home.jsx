import Hero from '@/components/home/Hero'
import TrustStrip from '@/components/home/TrustStrip'
import ServicesBento from '@/components/home/ServicesBento'
import ClientsMarquee from '@/components/home/ClientsMarquee'
import CustomiseCTA from '@/components/home/CustomiseCTA'
import QuoteBanner from '@/components/home/QuoteBanner'

export default function Home() {
    return (
        <>
            <Hero />
            <TrustStrip />
            <ServicesBento />
            <ClientsMarquee />
            <CustomiseCTA />
            <QuoteBanner />
        </>
    )
}