import { ScrollViewStyleReset } from 'expo-router/html';

// This file is web-only and used to configure the root HTML for every
// web page during static rendering.
// The contents of this function only run in Node.js environments and
// do not have access to the DOM or browser APIs.
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="description" content="ClearTab — Split bills, track spending, and settle up effortlessly." />
        <title>ClearTab</title>

        {/* Inter font from Google Fonts — industry-standard UI typeface */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />

        {/*
          Disable body scrolling on web. This makes ScrollView components work closer to how they do on native.
          However, body scrolling is often nice to have for mobile web. If you want to enable it, remove this line.
        */}
        <ScrollViewStyleReset />

        {/* Using raw CSS styles as an escape-hatch to ensure the background color never flickers in dark-mode. */}
        <style dangerouslySetInnerHTML={{ __html: globalStyles }} />
        {/* Add any additional <head> elements that you want globally available on web... */}
      </head>
      <body>{children}</body>
    </html>
  );
}

const globalStyles = `
/* ─── Global Reset & Font ────────────────────────────────── */
* {
  box-sizing: border-box;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

body {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  background-color: #08080D;
  color: #fff;
  margin: 0;
  padding: 0;
  /* Strong ambient glows — these are what make the frosted glass cards visible */
  background-image:
    radial-gradient(ellipse 80% 60% at 20% 15%, rgba(187, 134, 252, 0.18) 0%, transparent 65%),
    radial-gradient(ellipse 70% 50% at 75% 65%, rgba(3, 218, 198, 0.12) 0%, transparent 60%),
    radial-gradient(ellipse 60% 50% at 50% 40%, rgba(139, 92, 246, 0.10) 0%, transparent 55%),
    radial-gradient(ellipse 50% 40% at 85% 20%, rgba(236, 72, 153, 0.08) 0%, transparent 50%);
}

@media (prefers-color-scheme: dark) {
  body {
    background-color: #0A0A0F;
  }
}

/* ─── Scrollbar Styling ──────────────────────────────────── */
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: rgba(187, 134, 252, 0.25);
  border-radius: 3px;
}
::-webkit-scrollbar-thumb:hover {
  background: rgba(187, 134, 252, 0.45);
}

/* ─── Smooth Transitions ─────────────────────────────────── */
a, button, [role="button"] {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

/* ─── Selection Color ────────────────────────────────────── */
::selection {
  background-color: rgba(187, 134, 252, 0.3);
  color: #fff;
}
`;
