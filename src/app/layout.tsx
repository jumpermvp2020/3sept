import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import './globals.css'

const title = '3 сентября - Четвёртого не будет!'
const description =
  'Поймай 10 листков календаря на скорость и вызови друга на поединок. Игра по мотивам песни Михаила Шуфутинского.'
const url = 'https://3sept.ru'
const preview = '/gazette.jpg'

export const viewport: Viewport = { themeColor: '#f5efdb' }

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title,
  description,
  alternates: { canonical: url },
  manifest: '/manifest.json',
  icons: { icon: '/date.svg' },
  openGraph: {
    title,
    description,
    url,
    type: 'website',
    locale: 'ru_RU',
    siteName: '3 сентября',
    images: [{ url: preview, width: 1200, height: 630, alt: title }],
  },
  twitter: { card: 'summary_large_image', title, description, images: [preview] },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <link rel="preload" href="/september.webp" as="image" />
        <link rel="preload" href="/invaders.webp" as="image" />
        <link rel="preload" href="/terminator.webp" as="image" />
        <link rel="preload" href="/neo.webp" as="image" />
        <link rel="preload" href="/delorean.webp" as="image" fetchPriority="low" />
        <link rel="preload" href="/pikachu.webp" as="image" fetchPriority="low" />
        <link rel="preload" href="/doc.webp" as="image" fetchPriority="low" />
        <link rel="preload" href="/marty.webp" as="image" fetchPriority="low" />
        {/* Яндекс.Метрика */}
        <Script
          id="yandex-metrika"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(m,e,t,r,i,k,a){
                  m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
                  m[i].l=1*new Date();
                  for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
                  k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
              })(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=104007551', 'ym');

              ym(104007551, 'init', {ssr:true, webvisor:true, clickmap:true, ecommerce:"dataLayer", accurateTrackBounce:true, trackLinks:true});
            `,
          }}
        />

        {/* Google Analytics */}
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-VMLREZF0K9" strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-VMLREZF0K9');
          `}
        </Script>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'VideoGame',
              name: title,
              description,
              url,
              image: url + preview,
              genre: 'Arcade',
              gamePlatform: 'Web Browser',
              isAccessibleForFree: true,
            }),
          }}
        />
      </head>
      <body>
        <noscript>
          Для игры включи JavaScript.
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://mc.yandex.ru/watch/104007551" width="1" height="1" alt="" />
        </noscript>
        {children}
      </body>
    </html>
  )
}
