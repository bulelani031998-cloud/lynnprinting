import { Link } from 'react-router-dom'
import ContactIcon from '@/components/ui/ContactIcon'
import { hasAnyContact, telHref, useContact, whatsappUrl } from '@/lib/contact'

const quickLinks = [
    { to: '/shop', label: 'Shop' },
    { to: '/services', label: 'Services' },
    { to: '/customise', label: 'Customise' },
    { to: '/our-work', label: 'Our Work' },
    { to: '/about', label: 'About' },
    { to: '/resellers', label: 'Resellers' },
    { to: '/quote', label: 'Request a Quote' },
    { to: '/contact', label: 'Contact' },
]

function Row({ icon, href, external, children }) {
    const content = (
        <>
            <ContactIcon name={icon} size={16} className="mt-0.5 shrink-0 text-brand-light" />
            <span className="whitespace-pre-line break-words">{children}</span>
        </>
    )
    const cls = 'flex items-start gap-3 text-sm text-muted'

    return href ? (
        <a
            href={href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noreferrer' : undefined}
            className={`${cls} transition-colors hover:text-white`}
        >
            {content}
        </a>
    ) : (
        <div className={cls}>{content}</div>
    )
}

export default function Footer() {
    const { contact } = useContact()

    return (
        <footer className="relative overflow-hidden border-t border-line bg-ink">
            <div
                aria-hidden
                className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[50rem] -translate-x-1/2 rounded-full bg-brand/15 blur-[120px]"
            />
            <div className="relative mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-3">
                <div>
                    <img
                        src="/logo.jpeg"
                        alt="LYNN Printing & Embroidery"
                        className="h-16 w-auto max-w-[200px] rounded-xl bg-white object-contain p-1.5"
                    />
                    <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">
                        Printing, embroidery, branded clothing, workwear, promotional products, banners and
                        event branding in South Africa.
                    </p>
                </div>

                <div>
                    <h4 className="mb-4 text-sm font-semibold uppercase tracking-widest text-white">Quick links</h4>
                    <ul className="grid grid-cols-2 gap-2">
                        {quickLinks.map((l) => (
                            <li key={l.to}>
                                <Link to={l.to} className="text-sm text-muted transition-colors hover:text-brand-light">
                                    {l.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>

                <div>
                    <h4 className="mb-4 text-sm font-semibold uppercase tracking-widest text-white">Contact</h4>
                    {hasAnyContact(contact) ? (
                        <div className="space-y-3">
                            {contact.phone && <Row icon="phone" href={telHref(contact.phone)}>{contact.phone}</Row>}
                            {contact.whatsapp && (
                                <Row icon="chat" href={whatsappUrl(contact.whatsapp)} external>
                                    WhatsApp: {contact.whatsapp}
                                </Row>
                            )}
                            {contact.email && <Row icon="mail" href={`mailto:${contact.email}`}>{contact.email}</Row>}
                            {contact.address && <Row icon="pin">{contact.address}</Row>}
                            {contact.hours && <Row icon="clock">{contact.hours}</Row>}
                        </div>
                    ) : (
                        <p className="text-sm text-muted">Contact details coming soon.</p>
                    )}

                    {(contact.facebook || contact.instagram) && (
                        <div className="mt-5 flex gap-4 text-sm">
                            {contact.facebook && (
                                <a href={contact.facebook} target="_blank" rel="noreferrer" className="text-muted transition-colors hover:text-brand-light">
                                    Facebook
                                </a>
                            )}
                            {contact.instagram && (
                                <a href={contact.instagram} target="_blank" rel="noreferrer" className="text-muted transition-colors hover:text-brand-light">
                                    Instagram
                                </a>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="relative border-t border-line px-6 py-6 text-center text-xs text-muted">
                © {new Date().getFullYear()} LYNN PRINTING & EMBROIDERY. All rights reserved.
            </div>
        </footer>
    )
}