const icons = {
    phone: [
        'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
    ],
    mail: [
        'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z',
        'm22 6-10 7L2 6',
    ],
    pin: [
        'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z',
        'M9 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
    ],
    clock: ['M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20', 'M12 6v6l4 2'],
    chat: ['M7.9 20A9 9 0 1 0 4 16.1L2 22Z'],
}

export default function ContactIcon({ name, size = 20, className }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden
        >
            {(icons[name] || []).map((d, i) => (
                <path key={i} d={d} />
            ))}
        </svg>
    )
}