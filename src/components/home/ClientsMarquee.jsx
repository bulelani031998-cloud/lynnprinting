import SectionHeading from '@/components/ui/SectionHeading'
import Marquee from '@/components/ui/Marquee'

const clients = [
    'Department of Health',
    'Tshwane University of Technology',
    'SASCO',
    'Bokamoso Passenger Services',
    'Astron Energy',
    'The Joint Civils',
    'Hardley Protection Service',
    'ACTOM',
    'GSS',
    'Lekgolo Events',
    'GMS Africa',
    'Jacky Motsengwa Soccer Academy',
    'Madileng Lodge',
]

export default function ClientsMarquee() {
    return (
        <section className="border-y border-line bg-surface/30 py-24">
            <SectionHeading eyebrow="Trusted partnerships" title="Our clients" />
            <Marquee className="mt-14">
                {clients.map((c) => (
                    <div
                        key={c}
                        className="flex h-20 min-w-[220px] items-center justify-center rounded-2xl border border-line bg-surface px-8 text-center text-sm font-medium text-muted transition-colors hover:border-brand/50 hover:text-white"
                    >
                        {c}
                    </div>
                ))}
            </Marquee>
        </section>
    )
}