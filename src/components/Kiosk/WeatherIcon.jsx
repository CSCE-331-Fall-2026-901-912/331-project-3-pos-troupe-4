const CLOUD = 'M6.5 18a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10-1 4.5 4.5 0 0 1 1 9z';

const SHAPES = {
    clear: (
        <>
            <circle cx="12" cy="12" r="5" />
            <path d="M12 2.5v2 M12 19.5v2 M2.5 12h2 M19.5 12h2 M5.3 5.3l1.4 1.4 M17.3 6.7l1.4-1.4 M5.3 18.7l1.4-1.4 M17.3 17.3l1.4 1.4" />
        </>
    ),
    partly: (
        <>
            <circle cx="8" cy="8" r="3" />
            <path d="M8 1.5v1.5 M1.5 8h1.5 M13 8h1.5 M3.4 3.4l1.1 1.1 M12.6 3.4l-1.1 1.1" />
            <path d="M10.55 20.6a2.8 2.8 0 0 1 0-5.6 3.85 3.85 0 0 1 7-.7 3.15 3.15 0 0 1 .7 6.3z" />
        </>
    ),
    cloud: <path d={CLOUD} />,
    fog: (
        <>
            <path d={CLOUD} transform="translate(0 -2)" />
            <path d="M4 19h16 M7 22h10" />
        </>
    ),
    drizzle: (
        <>
            <path d={CLOUD} transform="translate(0 -2)" />
            <path d="M8 19v1.5 M12 20.5v1.5 M16 19v1.5" />
        </>
    ),
    rain: (
        <>
            <path d={CLOUD} transform="translate(0 -2)" />
            <path d="M8 18.5v3 M12 19.5v3 M16 18.5v3" />
        </>
    ),
    snow: (
        <>
            <path d={CLOUD} transform="translate(0 -2)" />
            <path d="M8 19h.01 M12 20.5h.01 M16 19h.01 M10 22.5h.01 M14 22.5h.01" />
        </>
    ),
    storm: (
        <>
            <path d={CLOUD} transform="translate(0 -3)" />
            <path d="M13 13l-3.5 5h5L11 23" />
        </>
    ),
};

function kindForCode(code) {
    if (typeof code !== 'number') return null;
    if (code === 0) return 'clear';
    if (code <= 2) return 'partly';
    if (code === 3) return 'cloud';
    if (code === 45 || code === 48) return 'fog';
    if (code >= 51 && code <= 57) return 'drizzle';
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
    if (code >= 95) return 'storm';
    return 'cloud';
}

export default function WeatherIcon({ code, size = 24, className }) {
    const kind = kindForCode(code);
    if (!kind) return null;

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
            aria-hidden="true"
            focusable="false"
        >
            {SHAPES[kind]}
        </svg>
    );
}